const fs = require('node:fs');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8');
const map=JSON.parse(read('data/130400.json')).features.map(f=>({code:f.properties.adcode,name:f.properties.name,center:f.properties.centroid||f.properties.center,rings:f.geometry.coordinates}));
const head='const areas='+JSON.stringify(map)+', subareas='+read('data/towns.json')+', icons='+read('data/icons.json')+';';
const code=['engine','journal','regions','map','ui','indicators','charts','details','workspace','tracking','motion','events'].map(f=>read('src/'+f+'.js')).join('\n');
const fonts=[400,700].map(weight=>{
 const asset=fs.readFileSync('data/NB-'+weight+'.woff2').toString('base64');
 return `@font-face{font-family:NB;src:url(data:font/woff2;base64,${asset}) format("woff2");font-display:swap;font-weight:${weight};unicode-range:U+0020-0060,U+007B-007E}`;
}).join('\n');
const html=read('src/shell.html').replace('/* CSS */',()=>[fonts,read('src/style.css'),read('src/workspace.css'),read('src/indicators.css'),read('src/charts.css'),read('src/tracking.css')].join('\n')).replace('/* APP */',()=>head+'\n'+code)
.replace('<!-- CREDITS -->',()=>'<!--\n'+read('data/lucide-license.txt')+'\n-->')
fs.writeFileSync('index.html',html);
fs.writeFileSync('county.html',html.replace('<body>','<body data-county="130425">'));
fs.writeFileSync('monitor.html',html.replace('<body>','<body data-screen="city">'));
console.log('Built index.html', Buffer.byteLength(html));
