"""Check public site files without emitting credential values or visitor data."""
from pathlib import Path
from html.parser import HTMLParser
import base64, hashlib, json, re, subprocess, sys

ROOT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parents[2]
class Page(HTMLParser):
    def __init__(self):
        super().__init__();self.meta=[];self.scripts=[];self.forms=[];self.fields=[];self.handlers=[];self.resources=[];self.current=None
    def handle_starttag(self,tag,attrs):
        attributes=dict(attrs)
        if tag=='meta':self.meta.append(attributes)
        if tag=='script':self.current={'src':attributes.get('src'),'type':attributes.get('type'),'body':''};self.scripts.append(self.current)
        if tag=='form':self.forms.append(attributes)
        if tag in ['input','textarea','select']:self.fields.append(attributes)
        for key,value in attrs:
            if key.startswith('on'):self.handlers.append(key)
            if key in ['src','href','action'] and value:self.resources.append(value)
    def handle_data(self,value):
        if self.current:self.current['body']+=value
    def handle_endtag(self,tag):
        if tag=='script':self.current=None

try:
    git_root=Path(subprocess.check_output(['git','-C',str(ROOT),'rev-parse','--show-toplevel'],text=True,stderr=subprocess.DEVNULL).strip()).resolve()
    assert git_root==ROOT
    files=subprocess.check_output(['git','-C',str(ROOT),'ls-files','--cached','--others','--exclude-standard'],text=True).splitlines()
except (subprocess.CalledProcessError,AssertionError):
    files=[p.relative_to(ROOT).as_posix() for p in ROOT.rglob('*') if p.is_file() and '.git' not in p.parts and '__pycache__' not in p.parts]
patterns={
    'private-key':r'-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----',
    'github-token':r'\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{60,})\b',
    'aws-access-key':r'\b(?:AKIA|ASIA)[A-Z0-9]{16}\b',
    'openai-key':r'\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{32,}\b',
    'stripe-secret':r'\b(?:sk|rk)_live_[A-Za-z0-9]{20,}\b',
    'password-assignment':r'(?i)\b(?:password|client_secret|api_secret|access_token|refresh_token)\s*[:=]\s*[\"\'][^\"\']{8,}[\"\']',
}
errors=[];pages=0;forms=0
def require(condition,message):
    if not condition:errors.append(message)
for relative in files:
    path=ROOT/relative
    require(path.resolve().is_relative_to(ROOT),'A file escapes the public site root.')
    require(path.name not in ['.env','id_rsa','id_ed25519'] and not (path.name.startswith('.env.') and path.name!='.env.example') and path.suffix.lower() not in ['.pem','.key','.p12','.pfx','.ncard','.zip','.docx','.xlsx'],relative+': private document/key/archive type must not be committed to this public site.')
    require(not any(part in ['Data','Backups','Exports','ClientDesk','OperationsDesk','CardStudio','client-data','.private','Clients'] for part in Path(relative).parts),relative+': private client workspace path.')
    if path.suffix.lower() not in ['.html','.js','.mjs','.css','.md','.txt','.json','.xml','.yml','.yaml','.py','.cjs'] or path.stat().st_size>2_000_000:continue
    text=path.read_text(encoding='utf-8',errors='replace')
    for label,pattern in patterns.items():
        for match in re.finditer(pattern,text):errors.append(relative+':'+str(text[:match.start()].count('\n')+1)+': suspected '+label+' (value withheld).')
    if path.suffix!='.html' or relative.startswith('_ops/') or not re.search(r'<head\b',text,re.I):continue
    pages+=1;p=Page();p.feed(text)
    policies=[m.get('content','') for m in p.meta if m.get('http-equiv','').lower()=='content-security-policy']
    require(len(policies)==1,relative+': needs one browser content security policy.')
    if not policies:continue
    directives={segment.split()[0]:segment.split()[1:] for segment in policies[0].split(';') if segment.strip()}
    poolbizz_setup=relative=='poolbizz/setup/index.html'
    poolbizz_verify=relative=='poolbizz/verify/index.html'
    for key in ['default-src','object-src','base-uri','worker-src']:
        require(directives.get(key)==["'none'"],relative+': '+key+' must be disabled.')
    auth_frame=['https://poolbizz-41cb6.firebaseapp.com'] if poolbizz_setup else ["'none'"]
    require(directives.get('frame-src')==auth_frame,relative+': unexpected frame policy.')
    require(directives.get('script-src-attr')==["'none'"],relative+': inline event handlers must be disabled.')
    require("'self'" in directives.get('script-src',[]) and not any(x in directives.get('script-src',[]) for x in ["'unsafe-inline'","'unsafe-eval'",'*','https:']),relative+': script policy allows broad or unsafe execution.')
    allowed_scripts=["'self'",'https://apis.google.com'] if poolbizz_setup else ["'self'",'https://www.googletagmanager.com']
    require(all(value in allowed_scripts or re.fullmatch(r"'sha256-[A-Za-z0-9+/]{43}='",value) for value in directives.get('script-src',[])),relative+': unapproved script source.')
    if poolbizz_setup:
        auth_network={'https://poolbizz-api.nubric.dev','https://identitytoolkit.googleapis.com',
                      'https://securetoken.googleapis.com','https://poolbizz-41cb6.firebaseapp.com'}
        require(set(directives.get('connect-src',[]))==auth_network,relative+': unexpected owner setup API or auth provider.')
    if poolbizz_verify:
        require(directives.get('connect-src')==["'none'"],relative+': verification handoff must not make network requests.')
        require(directives.get('script-src')==["'self'"],relative+': verification handoff must use only its own script.')
    require(not p.handlers,relative+': inline event handler found.')
    referrer='no-referrer' if poolbizz_setup or poolbizz_verify else 'strict-origin-when-cross-origin'
    require(any(m.get('name')=='referrer' and m.get('content')==referrer for m in p.meta),relative+': needs an explicit privacy-preserving referrer policy.')
    first_resource=re.search(r'<(?:script|link|style)\b',text,re.I)
    policy_position=text.find('http-equiv="Content-Security-Policy"')
    require(not first_resource or policy_position<first_resource.start(),relative+': policy appears after resource loading.')
    require(not any(url.startswith(('http:','javascript:','//')) for url in p.resources),relative+': insecure or executable resource/link URL.')
    for script in p.scripts:
        if script['src']:
            if poolbizz_setup:
                expected_source=re.fullmatch(r'\./owner-web\.js\?v=email-link-[1-9][0-9]{0,3}',script['src']) and script['type']=='module'
            elif poolbizz_verify:
                expected_source=script['src']=='./return.mjs?v=owner-setup-5' and script['type']=='module'
            else:
                expected_source=script['src'].startswith('/assets/')
            require(expected_source,relative+': unexpected script tag source.')
        else:
            require(script['type'] in ['application/ld+json','application/json'],relative+': executable inline script.')
            if script['body']:
                expected="'sha256-"+base64.b64encode(hashlib.sha256(script['body'].encode()).digest()).decode()+"'"
                require(expected in directives.get('script-src',[]),relative+': structured-data hash is stale.')
                try:json.loads(script['body'])
                except ValueError:errors.append(relative+': invalid structured data.')
    require(directives.get('form-action')==["'none'"],relative+': native form submissions must be disabled.')
    require(not any(form.get('action') for form in p.forms), relative+': unexpected form destination.')
    if relative in {'contact.html','start-a-project.html'}:
        inquiries=[form for form in p.forms if form.get('id')=='project-brief']
        require(len(inquiries)==1 and inquiries[0].get('data-delivery')=='direct' and inquiries[0].get('data-key')=='58efb666-70b6-4c2c-9843-2498f1222def',relative+': unexpected public inquiry form ID.')
        require(set(directives.get('connect-src',[]))=={"'self'",'https://api.web3forms.com/submit','https://www.googletagmanager.com','https://*.google-analytics.com','https://*.google.com'},relative+': invalid inquiry connection policy.')
        require(all(identifier in text for identifier in ['brief-draft','brief-copy','brief-botcheck']),relative+': missing fallback or spam control.')
        require('mailto:info@nubric.dev' in p.resources,relative+': missing direct email option.')
        require(not any('formaction' in field for field in p.fields),relative+': unexpected alternate form destination.')
        for ext in ['js','css']:
            asset='assets/pixel/inquiry.'+ext
            version=hashlib.sha256((ROOT/asset).read_text(encoding='utf8').encode()).hexdigest()[:10]
            require('/'+asset+'?v='+version in p.resources,relative+': missing or stale '+asset)
        forms+=len(inquiries)

require(pages>=32,'Expected studio, portfolio and retained app-support pages were not all checked.')
require(forms==2,'Expected two inquiry forms.')
if errors:
    print(json.dumps({'passed':False,'errors':errors},indent=2));sys.exit(1)
print(json.dumps({'passed':True,'publicFilesChecked':len(files),'protectedHtmlPages':pages,'directInquiryForms':forms,'secretPatternMatches':0,'unsafeInlineScripts':0},indent=2))
