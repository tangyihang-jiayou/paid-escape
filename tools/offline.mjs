// Package a double-clickable copy of the game. No bundler or network required.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const src=fileURLToPath(new URL('../',import.meta.url));
const read=name=>readFileSync(src+name,'utf8');
const type={png:'image/png',webp:'image/webp',mp3:'audio/mpeg',woff2:'font/woff2'};
const inline=path=>'data:'+type[path.split('.').pop()]+';base64,'+readFileSync(src+path).toString('base64');
const html=read('index.html')
  .replace(/<link rel="preload".*?>\s*/g,'')
  .replace(/<meta property="og:.*?>\s*/g,'')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
  .replace(/<script src="(\w+\.js)"><\/script>/g,(_,file)=>'<script>'+read(file)+'</script>')
  .replace(/assets\/(audio\/)?[a-z]+\.(webp|png|woff2|mp3)/g,inline)
  .replace('</body>',()=>'<template id="font-license">'+read('assets/font-license.txt').replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template>\n</body>');
writeFileSync(process.argv[2]||src+'paid-escape.html',html);
