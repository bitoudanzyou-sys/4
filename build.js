// node build.js : src/ を1つの index.html にまとめる(外部読み込みなし)
const fs = require('fs'), r = f => fs.readFileSync(__dirname + '/src/' + f, 'utf8');
const js = ['content.js', 'content2.js', 'content3.js', 'content4.js', 'content5.js', 'game.js', 'save.js', 'net.js', 'ui.js'].map(r).join('\n');
const html = r('page.html').replace('/*CSS*/', () => r('style.css')).replace('/*QR*/', () => r('qrcode.min.js')).replace('/*JS*/', () => js);
fs.writeFileSync(__dirname + '/index.html', html);
// Claudeのページ用の試遊版(外部通信ができないので1台プレイのみ)
fs.writeFileSync(__dirname + '/preview.html', html.replace('/*ONLINE*/true', 'false').replace("/*PAGE*/''", "'https://claude.ai/artifact/78SE8A2wggztQpqGGTk18k'"));
console.log('index.html', Math.round(fs.statSync(__dirname + '/index.html').size / 1024) + 'KB');
