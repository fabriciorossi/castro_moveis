/* Usado pelo site e pela área da loja. */
// Foto do site: "images/sofas/sofa-city-1". Foto enviada pela área da loja: "foto:<código>".
const fotoUrl=(ref,mini)=>ref.startsWith('foto:')
  ?`/api/foto?id=${ref.slice(5)}${mini?'-mini':''}`
  :'/'+(mini?ref.replace(/\/([^/]+)$/,'/mini/$1'):ref)+'.webp';
const zapUrl=l=>'https://wa.me/55'+l.whatsapp;
// O mapa busca só rua e número: o que vem depois do traço (sala, "Extra") atrapalha.
const mapaUrl=l=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(l.endereco.split(/\s+[—–-]\s+/)[0]+', '+l.cidade.replace(/\s*\/\s*/g,', '));
