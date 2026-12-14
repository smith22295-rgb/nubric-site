const landing = 'https://nubric.dev/poolbizz/verify/';
const firebaseAction = 'https://poolbizz-41cb6.firebaseapp.com/__/auth/action';
const destinations = {
  setup: 'https://nubric.dev/poolbizz/setup/',
  desk: 'https://poolbizz.nubric.dev/',
  mobile: 'https://poolbizz.nubric.dev/open/owner-email-link',
  'setup-desk': 'https://poolbizz.nubric.dev/',
  'setup-mobile': 'https://poolbizz.nubric.dev/open/owner-email-link',
};

export function returnDestination(href) {
  if (typeof href !== 'string' || href.length > 4096) return null;
  let action, target;
  try {
    action = new URL(href);
    const nested = action.searchParams.get('link');
    if (nested) action = new URL(nested);
    target = new URL(action.searchParams.get('continueUrl') ?? href);
  } catch { return null; }
  const mode = action.searchParams.get('mode');
  const proof = action.searchParams.get('oobCode');
  const client = target.searchParams.get('client');
  const request = target.searchParams.get('request');
  if (!/^[A-Za-z0-9_.~-]{12,512}$/.test(proof ?? '')) return null;
  if (mode === 'signIn' && target.origin + target.pathname === landing &&
      Object.hasOwn(destinations, client) && /^[a-f0-9]{64}$/.test(request ?? '')) {
    const fragment = new URLSearchParams({ ownerLink: request, proof });
    if (client === 'setup-desk' || client === 'setup-mobile') fragment.set('setup', '1');
    const appClient=client==='mobile'||client==='setup-mobile';
    const base=appClient && target.searchParams.get('ios')!=='1' ? 'dev.nubric.poolbizz://owner-email-link' : destinations[client];
    const destination = base + '#' + fragment;
    if (client === 'setup-mobile') return { destination, opensApp: true, webFallback: destinations.desk + '#' + fragment };
    return { destination, opensApp: client === 'mobile' };
  }
  const supported = new Set(['resetPassword', 'verifyEmail', 'recoverEmail', 'verifyAndChangeEmail', 'revertSecondFactorAddition']);
  const apiKey = action.searchParams.get('apiKey');
  if (!supported.has(mode) || !/^[\w-]{35,60}$/.test(apiKey ?? '')) return null;
  const signup = new URL('/signup?verify=1', destinations.desk);
  if (mode === 'verifyEmail' && target.href === signup.href) {
    signup.hash = new URLSearchParams({ verifyEmail: proof }).toString();
    return { destination: signup.href, opensApp: false };
  }
  const url = new URL(firebaseAction);
  for (const key of ['mode', 'oobCode', 'apiKey', 'continueUrl', 'lang']) {
    const value = action.searchParams.get(key);
    if (value) url.searchParams.set(key, value);
  }
  return { destination: url.href, opensApp: false };
}

if (typeof document !== 'undefined') {
  const result = returnDestination(location.href);
  const status = document.getElementById('link-status');
  if (result) {
    history.replaceState(null, '', location.pathname);
    const iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (result.webFallback && !iPhone) {
      location.replace(result.webFallback);
    } else if (result.opensApp) {
      const open = document.getElementById('open-app');
      open.href = result.destination;
      open.hidden = false;
      status.textContent = result.webFallback ? 'Tap Open PoolBizz to finish verification and go to your homepage.' :
        'Open PoolBizz on the iPhone where you requested this link.';
      if (result.webFallback) {
        const web = document.getElementById('open-web');
        if (web) {
          web.href = result.webFallback;
          web.hidden = false;
        }
        // Keep the installed app's one-tap flow. iOS opens the associated
        // HTTPS domain on an explicit tap for the new build.
        if (result.destination.startsWith('dev.nubric.poolbizz://')) location.href=result.destination;
      }
    } else location.replace(result.destination);
  } else {
    status.textContent = 'This sign-in link is unavailable. Return to PoolBizz to request a new link.';
  }
}
