/* Modo Realista: estado, desgaste, efeitos e defeitos. Nada aqui muda o modo Normal */
import {INJ,NCIL,DIANT,PRECO,FALHAS,DIESEL,TDZ} from './dados.js';
const cl=(v,a,b)=>v<a?a:v>b?b:v,R=Math.random,pick=a=>a[R()*a.length|0];
export const DENT=t=>/^(quatro|mpi|ohc|cinco)$/.test(t); // motores com correia dentada
export const ATROPELA=t=>t=='cinco'; // pistão alcança a válvula se a correia arrebentar
export const VENTEL=t=>/^(quatro|mpi|ohc|cinco)$/.test(t); // ventoinha elétrica
export const CARDA=t=>t=='seis'||t=='injet'||DIESEL(t); // diferencial no eixo de trás
export const NG={besouro:4,kombi:4,opala:4,caravan:4,omega:5,suprema:5,kadett:5,f147:4,corcel:4,delrey:5,belina:5,palio:5,marea:5,mareaw:5,jacare:10,s113:10,p93:10,p93c:10,fnm:8,fnm180:8,fnm210:8,m1113:5,m1113b:5,f4000:4,valmet:8};
let modo=()=>0;export const defModo=f=>{modo=f};
/* vale para o save em Realista e para o carro de cliente que entrou com defeito desse modo */
export const real=c=>!!(c&&(modo()||c.ped&&c.ped.real));
const media=c=>{const v=Object.values(c.p||{});return v.length?v.reduce((a,b)=>a+b,0)/v.length:.9};
export function rl(c){if(c.rl)return c.rl;const cli=c.dono=='cliente',q=cli?.9:cl(media(c),.3,1),v=k=>cl(q+(R()-.5)*(cli?.12:k),cli?.72:.1,1);
 const n=NG[c.mod]||4;c.km=c.km||Math.round((cli?60000+R()*80000:25000+(1-q)*190000+R()*20000)/10)*10;
 return c.rl={dent:{v:v(.5),d:0,rot:0},cx:{sinc:Array.from({length:n},()=>v(.4)),rol:v(.4),garfo:v(.3),cp:v(.3),sat:v(.3),homo:v(.4),folga:cl(.15+(R()-.5)*(1-q)*.12,.08,.4),oleo:v(.4),off:{}},sus:{bucha:v(.4),pivo:v(.4),term:v(.4),rolr:v(.4),pneu:v(.5)},
  el:{fus:{ign:1,far:1,lan:1,ven:1},lam:{fe:1,fd:1,le:1,ld:1,pe:1,pd:1},ter:{motor:v(.3)>.4?1:.4,farol:1,tras:1},chi:{ig:1,fe:1,fd:1,tr:1,ve:1}}}}
const SUS=['bucha','pivo','term','rolr','pneu'],CX=['rol','garfo','cp','sat','homo'];
export const susReal=SUS;
/* nota de 0 a 1; devolve null quando o id não é daqui */
export function valR(c,k){const m=/^sinc(\d+)$/.exec(k);if(!m&&!SUS.includes(k)&&!CX.includes(k)&&!/^(dent|cxoleo|folga|el_\w+)$/.test(k))return null;const r=rl(c);if(m)return r.cx.off['sinc'+m[1]]?0:r.cx.sinc[m[1]-1]??1;if(SUS.includes(k))return r.sus[k];if(CX.includes(k))return r.cx.off[k]?0:r.cx[k];
 if(k=='dent')return r.dent.rot?0:r.dent.d?.3:r.dent.v;if(k=='cxoleo')return r.cx.oleo;if(k=='folga')return folgaOk(r.cx.folga)?1:.3;const[,g,i]=k.split('_');return r.el[g][i]}
export const folgaOk=f=>f>=.12&&f<=.20;
export function nomeR(c,k){const m=/^sinc(\d+)$/.exec(k);if(m)return`Anel sincronizador da ${m[1]}ª`;const e={el_fus_ign:DIESEL(c.t)?'Fusível do solenoide da bomba':'Fusível da ignição',el_fus_far:'Fusível do farol',el_fus_lan:'Fusível das lanternas',el_fus_ven:'Fusível da ventoinha',el_ter_motor:'Aterramento do motor',el_ter_farol:'Aterramento dos faróis',el_ter_tras:'Aterramento traseiro',el_chi_ig:DIESEL(c.t)?'Fio do solenoide da bomba':'Fio da ignição',el_chi_fe:'Fio do farol esquerdo',el_chi_fd:'Fio do farol direito',el_chi_tr:'Fio das lanternas',el_chi_ve:'Fio da ventoinha',el_lam_fe:'Lâmpada do farol esquerdo',el_lam_fd:'Lâmpada do farol direito',el_lam_le:'Lâmpada da lanterna esquerda',el_lam_ld:'Lâmpada da lanterna direita',el_lam_pe:'Lâmpada do freio esquerda',el_lam_pd:'Lâmpada do freio direita'};
 return{dent:'Correia dentada',rol:'Rolamentos do câmbio',garfo:'Garfos e trambulador',cp:CARDA(c.t)?'Coroa e pinhão do diferencial':'Coroa e pinhão',sat:CARDA(c.t)?'Satélites do diferencial':'Satélites e planetárias',homo:c.mod=='valmet'?'Cruzeta da tomada de força':DIANT(c.t)?'Juntas homocinéticas':c.t=='boxer'?'Trizetas dos semieixos':'Cruzetas do cardã',cxoleo:'Óleo do câmbio',folga:'Folga da coroa',bucha:'Buchas da suspensão',pivo:'Pivôs',term:'Terminais de direção',rolr:'Rolamentos de roda',pneu:'Pneus'}[k]||e[k]}
Object.assign(PRECO,{'#dent':90,'#sinc':150,'#rol':210,'#garfo':140,'#cp':620,'#sat':330,'#homo':260,'#cxoleo':70,'#folga':60,'#bucha':120,'#pivo':150,'#term':110,'#rolr':160,'#pneu':520,'#el_fus_ign':20,'#el_fus_far':20,'#el_fus_ven':20,'#el_ter_motor':50,'#el_ter_farol':50,'#el_chi_ig':80,'#el_chi_fe':60,'#el_chi_fd':60,'#el_chi_tr':60,'#el_chi_ve':60,'#el_lam_fe':30,'#el_lam_fd':30,'#el_lam_pe':20});
export const PREL={fus:4,lam:18,ter:0,chi:12};
/* tensão que chega em cada luz: 0 a 1 */
export function luz(c,k){const e=rl(c).el,b=c.bat>.15?1:0;const f=(a,l,t,h)=>b*a*Math.sqrt(Math.max(0,l*(t<.5?.35:1)*(h<.05?0:h<.9?.5:1)));return k=='fe'||k=='fd'?f(e.fus.far,e.lam[k],e.ter.farol,e.chi[k]):f(k[0]=='p'?1:e.fus.lan,e.lam[k],e.ter.tras,e.chi.tr)}
/* aplica o que é do modo Realista sobre o modelo do motor */
export function estR(c,E){if(!real(c))return E;const r=rl(c),d=r.dent,e=r.el;
 if(DENT(c.t)){if(d.rot)E.semComp=1;if(d.emp&&!d.rot)for(const k of E.cil)k.comp=Math.min(k.comp,.12);if(d.rot)for(const k of E.cil){k.comp*=.1;if(!INJ(c.t))k.faisca=0}else if(d.d){const f=[1,.7,.5,.2,.08][Math.min(4,Math.abs(d.d))];for(const k of E.cil)k.comp*=f;if(!INJ(c.t))E.ponto-=d.d*4;E.foraDent=d.d}}
 const ig=e.fus.ign*(e.chi.ig<.05?0:1);if(!ig)E.bobina=0;if(e.ter.motor<.5)E.bateria=Math.min(E.bateria,.24);
 if(VENTEL(c.t)&&(!e.fus.ven||e.chi.ve<.5))E.arref=Math.min(E.arref,.42);E.falhaFio=ig&&e.chi.ig<.9?1:0;return E}
export const impedeR=c=>{if(!real(c))return'';const r=rl(c);if(Object.keys(r.cx.off).length||r.cx.aberto)return'O câmbio está aberto. Feche em Câmbio.';if(r.cx.vazio)return'O câmbio está sem óleo. Ponha em Câmbio.';return''};
/* efeitos na pista */
export function pistaR(c){const r=rl(c),g=(v,a=.12,b=.55)=>cl((v-a)/(b-a),0,1),x=r.cx,s=r.sus;return{sinc:x.sinc.map(v=>1-g(v)),ronca:1-g(x.rol),escapa:1-g(x.garfo),zune:Math.max(1-g(x.cp),folgaOk(x.folga)?0:.6),tranco:cl((x.folga-.2)*5,0,1)+(1-g(x.sat))*.6,estala:1-g(x.homo),dur:1-g(x.oleo),jogo:1-g(Math.min(s.term,s.pivo)),solta:1-g(s.bucha),roncaR:1-g(s.rolr),pneu:.80+.20*g(s.pneu,.05,.6)}}
/* ---- desgaste: cada km na pista vale 200 no hodômetro ---- */
export const FATOR=200;
export function rodou(c,km,o={}){if(!real(c))return;const r=rl(c),K=km*FATOR;c.km+=K;if(c.dono!='meu')return;const d=(k,vida)=>{if(c.p[k]!=null)c.p[k]=Math.max(.05,c.p[k]-K/vida)},D=(b,k,v)=>b[k]=Math.max(.04,b[k]-K/v);
 for(let i=1;i<=NCIL[c.t];i++){d('vela'+i,30000);if(DIESEL(c.t))d('bico'+i,90000)}if(DIESEL(c.t)){d('filtro_comb',20000);d('turbo',260000)}d('platinado',18000);d('filtro',25000);d('correia',70000);d('cabo1',9e4);d('filtro_oleo',14000);D(r.dent,'v',75000);D(r.cx,'oleo',90000);const so=r.cx.oleo<.3?3:1;D(r.cx,'rol',260000/so);D(r.cx,'cp',300000/so);D(r.cx,'homo',220000);D(r.sus,'bucha',120000);D(r.sus,'pivo',150000);D(r.sus,'term',140000);D(r.sus,'rolr',180000);D(r.sus,'pneu',60000);
 if(c.fl)c.fl.oleo.q=Math.max(.05,c.fl.oleo.q-K/12000);if(c.ch){c.ch.amort_d=Math.max(.1,c.ch.amort_d-K/130000);c.ch.amort_t=Math.max(.1,c.ch.amort_t-K/140000)}
 if(DENT(c.t)&&!r.dent.rot&&r.dent.v<.14&&R()<km*.35)return quebraDent(c)}
export function quebraDent(c){const r=rl(c);r.dent.rot=1;r.dent.v=.04;if(ATROPELA(c.t)){c.p.cabecote=Math.min(c.p.cabecote??1,.08);r.dent.emp=1}return'dent'}
/* revisão: o que olhar e quanto ainda dura */
export function revisao(c){const r=rl(c),l=[['Óleo do motor',c.fl?c.fl.oleo.q:1,12000,'flu'],...(DIESEL(c.t)?[['Filtro de diesel',c.off.filtro_comb?0:c.p.filtro_comb??1,20000,'mot','filtro_comb'],['Bicos',Math.min(...Array.from({length:NCIL[c.t]},(_,i)=>c.off['bico'+(i+1)]?0:c.p['bico'+(i+1)]??1)),90000,'mot','bico1']]:[['Velas',Math.min(...Array.from({length:NCIL[c.t]},(_,i)=>c.off['vela'+(i+1)]?0:c.p['vela'+(i+1)]??1)),30000,'mot','vela1']]),...(c.p.platinado!=null?[['Platinado',c.p.platinado,18000,'mot','platinado']]:[]),['Filtro de ar',c.p.filtro??1,25000,'mot','filtro'],['Correia do alternador',c.p.correia??1,70000,'mot','correia'],...(DENT(c.t)?[['Correia dentada',r.dent.rot?0:r.dent.v,75000,'mot','correia']]:[]),['Embreagem',c.p.embreagem??1,120000,'mot','embreagem'],...(c.mod=='valmet'?[]:[['Freio dianteiro',c.ch?c.ch.pastilha:1,45000,'ch']]),[c.mod=='valmet'?'Freio':'Freio traseiro',c.ch?c.ch.lona:1,80000,'ch'],['Pneus',r.sus.pneu,60000,'ch'],['Óleo do câmbio',r.cx.oleo,90000,'cx']];return l.map(([n,v,vida,t,id])=>({n,v,id,km:Math.max(0,Math.round((v-.35)*vida/100)*100),t}))}
/* ---- defeitos que só aparecem no Realista ---- */
const T='boxer seis ohv ohc injet quatro mpi cinco '+TDZ,TD='ohc quatro mpi cinco',TF='ohc ohv quatro mpi cinco';
const F=(k,t,n,q,f,d,x)=>({k,t,n,q,f:c=>f(c,rl(c)),d,x,r:1});
export const REALF=[
F('dentp',TD,2,['Trocaram a correia dentada em outra oficina e ele voltou fraco, sem força nenhuma.','Depois que mexeram na correia do comando, nunca mais foi o mesmo.'],(c,r)=>{r.dent.v=.95;r.dent.d=pick([-2,2]);return['#dent']},'Compressão baixa e igual em todos os cilindros: comando fora do ponto. Confira as marcas da correia dentada.',150),
F('dentv',TD,1,['Comprei usado e ninguém sabe quando trocaram a correia dentada. Quero dormir tranquilo.'],(c,r)=>{r.dent.v=.18;return['#dent']},'Tire a correia do alternador e a capa. A dentada fica atrás. Alinhe as marcas antes de soltar.'),
F('dentq',TD,2,['Estava andando, deu um estalo e apagou. O motor de partida gira leve, leve, e não pega.'],(c,r)=>{quebraDent(c);return ATROPELA(c.t)?['#dent','cabecote']:['#dent']},'Gira leve e sem compressão em nenhum cilindro: correia dentada arrebentada. Veja se as válvulas sobreviveram.',300),
F('sinc',T,2,['Arranha toda vez que eu engato, mesmo com a embreagem no fundo.'],(c,r)=>{const i=1+(R()*Math.min(3,r.cx.sinc.length)|0);r.cx.sinc[i-1]=.12;c.ped_m=i;return['#sinc'+i]},'Ande e ache a marcha que arranha. Dentro do câmbio, troque o anel sincronizador dela.',350),
F('rolcx',T,2,['Faz um ronco grosso andando, em qualquer marcha. No ponto morto parado some.'],(c,r)=>{r.cx.rol=.12;r.cx.oleo=.2;return['#rol','#cxoleo']},'Ronco em qualquer marcha: rolamento do câmbio. Quase sempre foi falta de óleo.',350),
F('cp',T,3,['Zune na estrada feito avião. Se eu tiro o pé, o barulho muda.'],(c,r)=>{r.cx.cp=.14;r.cx.folga=.34;return['#cp','#folga']},'Zunido que muda com o pé: coroa e pinhão. Depois de trocar, acerte a folga entre eles.',500),
F('garfo',T,2,['A marcha pula fora sozinha quando acelero na subida.'],(c,r)=>{r.cx.garfo=.12;return['#garfo']},'Marcha que escapa sob carga: garfo gasto. Abra o câmbio.',300),
F('homo',TF,1,['Estala quando viro o volante todo, tec, tec, tec.'],(c,r)=>{r.cx.homo=.12;return['#homo']},'Estalo só virando: junta homocinética. Sai junto com o câmbio, em Câmbio.',150),
F('cruz','seis injet '+TDZ,1,['Dá uma pancada embaixo quando arranco e vibra na estrada.'],(c,r)=>{r.cx.homo=.12;return['#homo']},'Pancada na saída e vibração: cruzeta do cardã. Em Câmbio.',150),
F('bucha',T,1,['Toc-toc na frente em qualquer buraquinho.'],(c,r)=>{r.sus.bucha=.14;return['#bucha']},'Suba o carro e force a suspensão com a alavanca. Bucha rasgada deixa folga.'),
F('pivo',T,2,['A direção está boba e dá um estalo quando passo na lombada.'],(c,r)=>{r.sus.pivo=.13;return['#pivo']},'Alavanca embaixo do pneu: se a roda sobe e desce, é o pivô.'),
F('term',T,1,['O volante tem folga, viro um tanto e nada acontece.'],(c,r)=>{r.sus.term=.13;return['#term']},'Segure a roda dos lados e balance. Folga ali é terminal de direção.'),
F('rolr',T,1,['Um ronco que aumenta com a velocidade e muda quando faço curva.'],(c,r)=>{r.sus.rolr=.13;return['#rolr']},'Gire a roda no ar e escute. Ronco áspero é rolamento de roda.'),
F('farol',T,1,['Um farol não acende. O guarda já me parou.'],(c,r)=>{const l=pick(['fe','fd']);if(R()<.5){r.el.lam[l]=0;return['#el_lam_'+l]}r.el.chi[l]=0;return['#el_chi_'+l]},'Se um farol acende e o outro não, o fusível está bom. É lâmpada ou fio daquele lado.'),
F('fusq',T,2,['Os dois faróis apagaram. Troquei o fusível e queimou de novo na hora.'],(c,r)=>{r.el.fus.far=0;r.el.chi.fd=0;r.el.curto='far';return['#el_chi_fd','#el_fus_far']},'Fusível que queima de novo tem fio encostando na lata. Ache o fio em curto antes de pôr outro.',80),
F('terra',T,2,['A bateria é nova e mesmo assim ele só faz clac na partida.'],(c,r)=>{r.el.ter.motor=.3;return['#el_ter_motor']},'Meça a queda de tensão entre o motor e o negativo da bateria. Acima de 0,5 V é aterramento ruim.',100),
F('terraf',T,1,['Os faróis estão fracos, amarelados, os dois.'],(c,r)=>{r.el.ter.farol=.3;return['#el_ter_farol']},'Os dois fracos ao mesmo tempo: aterramento dos faróis oxidado.'),
F('interm',T,3,['Do nada ele corta e volta. Já fui em três mecânicos e na oficina ele nunca faz.'],(c,r)=>{r.el.chi.ig=.5;return['#el_chi_ig']},'Defeito que vai e vem é mau contato. Meça o fio da ignição balançando o chicote.',250),
F('vent',TD,2,['Na estrada vai bem, no trânsito ferve. Já troquei o radiador.'],(c,r)=>{if(R()<.5){r.el.fus.ven=0;return['#el_fus_ven']}r.el.chi.ve=0;return['#el_chi_ve']},'A ventoinha é elétrica. Se ela não liga, veja o fusível e o fio dela.',80)];
FALHAS.push(...REALF);
