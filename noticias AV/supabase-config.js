// Tenta várias CDNs: algumas redes escolares bloqueiam uma delas.
const CDNS = [
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm',
  'https://esm.sh/@supabase/supabase-js@2'
];
let createClient;
for(const url of CDNS){
  try { ({ createClient } = await import(url)); break; } catch(e){ console.warn('CDN falhou:', url); }
}
if(!createClient){
  document.body.insertAdjacentHTML('afterbegin',
    '<p style="background:#fbdcd6;color:#c0392b;padding:14px;margin:0;font-weight:600">Não foi possível ligar ao servidor. A rede ou o computador podem estar a bloquear o site — tenta noutra rede ou noutro browser.</p>');
  throw new Error('supabase-js não carregou');
}

const SUPABASE_URL = 'https://jgztvmerymispkksukll.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_ABfl8ZleRdR79xkZutkM6A_QgYE2WnZ';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export const DOMINIOS_PERMITIDOS = ['alvarovelho.org', 'alvarovelho.net'];

// Mantido para não partir ficheiros que ainda importam esta constante.
export const DOMINIO_ESCOLA = 'alvarovelho.net';

export function emailPermitido(email){
  const dominio = (email || '').trim().toLowerCase().split('@')[1];
  return DOMINIOS_PERMITIDOS.includes(dominio);
}
