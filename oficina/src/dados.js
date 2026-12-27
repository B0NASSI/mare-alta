export const MOTOR_DE={besouro:'boxer',kombi:'boxer',opala:'seis',caravan:'seis',omega:'injet',suprema:'injet',kadett:'quatro'};
export const INJ=t=>t=='injet'||t=='quatro';
export const NCIL={quatro:4,boxer:4,seis:6,injet:6};
export const ORDEM={boxer:[1,4,3,2],seis:[1,5,3,6,2,4],injet:[1,5,3,6,2,4],quatro:[1,3,4,2]};
// valores de serviço usados pelo jogo; tol = tolerância
export const REG={
boxer:{ponto:7.5,tolP:2,plat:.40,tolG:.05,valv:.12,tolV:.03,lenta:850,tolL:80,comp:[100,130],vac:[15,19]},
seis:{ponto:4,tolP:2,plat:.40,tolG:.05,valv:null,lenta:700,tolL:70,comp:[120,150],vac:[17,21]},
injet:{ponto:null,plat:null,valv:null,lenta:800,tolL:90,comp:[140,170],vac:[17,21]},
quatro:{ponto:null,plat:null,valv:null,lenta:850,tolL:90,comp:[150,180],vac:[17,21]}};
export const VARIANTE={besouro:'boxer',kombi:'boxer1600',opala:'seis250s',caravan:'seis',omega:'injet',suprema:'injet',kadett:'quatro'};
const RK={...REG.boxer,valv:.15,comp:[110,140]};
const R2={...REG.seis,ponto:8,valv:.22,tolV:.04};
export const reg=c=>c.mod=='kombi'?RK:c.mod=='opala'?R2:REG[c.t];
export const NOME={besouro:'Besouro 1300 (1975)',kombi:'Corujinha 1500 (1974)',opala:'Opalão 250-S (1976)',caravan:'Caravana 4.1 (1976)',omega:'Omegão 4.1 CD (1995)',suprema:'Supremona 4.1 CD (1995)',kadett:'Kadetão GSi 2.0 (1993)'};
export const VALOR={besouro:26000,kombi:42000,opala:68000,caravan:62000,omega:58000,suprema:64000,kadett:42000};
export const PRECO={filtro:35,carburador:420,coletor:260,distribuidor:280,tampa_dist:45,rotor:20,bobina:120,vela:18,cabo:22,correia:30,dinamo:320,alternador:380,polia:90,capela:260,bomba_comb:95,tampa_valv_d:40,tampa_valv_e:40,tampa_valv:70,balancim_d:180,balancim_e:180,balancins:320,cabecote_d:780,cabecote_e:780,cabecote:1450,escapamento:340,platinado:28,condensador:16,ventoinha:110,bomba_agua:140,radiador:480,filtro_oleo:28,tubo_ar:80,corpo_borb:390,tps:130,atuador_ml:190,flauta:210,bico:165,sensor_temp:55,sensor_rot:140,sonda:220,medidor_ar:640};
export const base=id=>id.replace(/\d+$/,'');
const R=Math.random,pick=a=>a[R()*a.length|0];
const cilN=t=>1+(R()*NCIL[t]|0);
/* defeitos: q = fala do cliente, f = estraga, a = peças culpadas, dica do mestre */
export const FALHAS=[
{k:'vela',t:'boxer seis injet quatro',n:1,q:['Tá falhando, parece que anda com um cilindro a menos.','Treme parado no sinal e perdeu força na subida.'],f(c){const i=cilN(c.t);c.p['vela'+i]=.12;return['vela'+i]},d:'Com o motor ligado, cancele um cilindro por vez. No que não mudar nada, está o problema.'},
{k:'cabo',t:'boxer seis injet quatro',n:1,q:['Em dia de chuva falha, no seco melhora um pouco.','Dá uns trancos quando acelero.'],f(c){const i=cilN(c.t);c.p['cabo'+i]=.15;return['cabo'+i]},d:'A vela pode estar boa. Se o cilindro não tem faísca, olhe o cabo.'},
{k:'plat',t:'boxer seis',n:1,q:['Custa a pegar de manhã e falha em alta.','Morreu na rua, esperou e pegou de novo.'],f(c){c.p.platinado=.18;c.aj.plat=.3;return['platinado']},d:'Faísca fraca em todos os cilindros vem de antes da tampa do distribuidor. Abra e olhe o platinado.'},
{k:'cond',t:'boxer seis',n:2,q:['Dá uns estouros e a faísca anda fraquinha, já troquei as velas.','Troquei o platinado faz um mês e já queimou.'],f(c){c.p.condensador=.1;c.p.platinado=.45;return['condensador','platinado']},d:'Platinado que queima rápido tem culpado: o condensador.'},
{k:'bobina',t:'boxer seis injet quatro',n:2,q:['Esquenta e morre. Depois que esfria, pega.','Falha tudo quando pega estrada.'],f(c){c.p.bobina=.13;return['bobina']},d:'Faísca fraca em todos, com platinado bom? Bobina.'},
{k:'tampa',t:'boxer seis',n:2,q:['Depois que lavei o motor não ficou mais bom.','Falha embaralhada, uma hora é um cilindro, outra hora é outro.'],f(c){c.p.tampa_dist=.14;return['tampa_dist']},d:'Tampa trincada deixa a faísca fugir. Tire e olhe por dentro.'},
{k:'carb',t:'boxer seis',n:1,q:['Acelero e ele engasga, parece que vai morrer.','Não segura a lenta, tenho que ficar no pedal.'],f(c){c.p.carburador=.3;c.aj.mist=-.38;c.aj.lenta*=.9;return['carburador']},d:'Giclê sujo empobrece a mistura. Limpe o carburador e depois regule.'},
{k:'rico',t:'boxer seis',n:1,q:['Tá bebendo demais e fumando preto.','Cheiro forte de gasolina e vela preta.'],f(c){c.aj.mist=.62;c.p.filtro=.2;return['filtro']},d:'Fumaça preta é gasolina sobrando. Veja o filtro de ar e a mistura.'},
{k:'bomba',t:'boxer seis',n:1,q:['Na subida ele apaga, no plano vai.','Anda um pouco e morre como se faltasse gasolina.'],f(c){c.p.bomba_comb=.2;return['bomba_comb']},d:'Teste a pressão de combustível. Diafragma da bomba resseca.'},
{k:'dinamo',t:'boxer seis injet quatro',n:1,q:['A bateria arria de um dia pro outro. A luz vermelha fica acesa.','Farol fraco e já troquei a bateria.'],f(c){const p=c.t=='boxer'?'dinamo':'alternador';c.p[p]=.15;c.p.correia=.5;c.bat=.35;return[p]},d:'Meça a carga com o motor ligado. Bateria nova não resolve gerador ruim.'},
{k:'correia',t:'boxer seis injet quatro',n:1,q:['Tá gritando quando ligo de manhã.','Chiado na frente do motor quando acelero.'],f(c){c.p.correia=.12;return['correia']},d:'Chiado que acompanha o giro na partida é correia.'},
{k:'valvulas',t:'boxer',n:1,q:['Tá batendo tec-tec-tec, igual máquina de costura.','Um barulhinho metálico que aumenta quando acelero.'],f(c){c.aj.valv[R()*4|0]=.32;c.aj.valv[R()*4|0]=.27;return[]},d:'Tec-tec na metade da rotação é folga de válvula. Regule com o motor frio.'},
{k:'valvpresa',t:'boxer',n:2,q:['Perdeu força e na lenta fica capenga, mas não faz barulho nenhum.'],f(c){const i=pick([0,2]);c.aj.valv[i]=0;return[]},d:'Motor quieto demais também é defeito. Meça a compressão e confira a folga da válvula.'},
{k:'tucho',t:'seis injet quatro',n:3,q:['Tá com um tec-tec na tampa que não some nem quente.'],f(c){c.p.balancins=.2;return['balancins']},d:'Esse motor tem tucho hidráulico, não regula com lâmina. Olhe o conjunto dos balancins.'},
{k:'junta',t:'seis injet quatro',n:3,q:['Baixa água, sai fumaça branca e o óleo ficou cor de café com leite.'],f(c){c.p.cabecote=.18;return['cabecote']},d:'Óleo com água e compressão baixa em cilindros vizinhos: junta do cabeçote.'},
{k:'cabvw',t:'boxer',n:3,q:['Perdeu a força de um lado só, e o mecânico anterior já trocou tudo de elétrica.'],f(c){const p=pick(['cabecote_d','cabecote_e']);c.p[p]=.28;return[p]},d:'Compressão baixa em dois cilindros do mesmo lado: cabeçote.'},
{k:'escape',t:'boxer seis injet quatro',n:1,q:['Virou um avião, o vizinho já reclamou.','Tá soprando e estourando quando tiro o pé.'],f(c){c.p.escapamento=.12;return['escapamento']},d:'Ouça de onde vem o ronco. Escape furado estoura na redução.'},
{k:'agua',t:'seis injet quatro',n:2,q:['O ponteiro da temperatura sobe no trânsito.','Pinga água na frente do motor.'],f(c){c.p.bomba_agua=.18;return['bomba_agua']},d:'Olhe a bomba de água e o radiador antes de culpar o motor.'},
{k:'radiador',t:'seis injet quatro',n:2,q:['Em estrada vai bem, parado no trânsito ferve.'],f(c){c.p.radiador=.2;return['radiador']},d:'Radiador entupido não dá conta no trânsito.'},
{k:'ponto',t:'boxer seis',n:1,q:['Bate pino na subida que dá dó.','Mexeram nele e ficou grilando.'],f(c){c.aj.ponto+=9;return[]},d:'Grilando na subida: ponto adiantado. Lâmpada estroboscópica nele.'},
{k:'atras',t:'boxer seis',n:1,q:['Ficou manco, esquenta e não anda nada.'],f(c){c.aj.ponto-=9;return[]},d:'Sem força e quente, sem falhar cilindro: confira o ponto.'},
{k:'temp',t:'injet quatro',n:2,q:['A luz da injeção acendeu e de manhã custa a pegar.','Tá gastando muito e a luz amarela acendeu.'],f(c){c.p.sensor_temp=.1;return['sensor_temp']},d:'Leia o código antes de trocar qualquer peça.'},
{k:'tps',t:'injet quatro',n:2,q:['Dá um buraco quando piso no acelerador.','Acelera sozinho às vezes, luz da injeção acesa.'],f(c){c.p.tps=.1;return['tps']},d:'Buraco na retomada com luz acesa: leia o código.'},
{k:'sonda',t:'injet quatro',n:2,q:['O consumo dobrou e o escape cheira forte.'],f(c){c.p.sonda=.1;return['sonda']},d:'Consumo alto com o resto bom: sonda. O código confirma.'},
{k:'maf',t:'injet quatro',n:3,q:['Morre quando paro no sinal e ficou sem força.'],f(c){c.p.medidor_ar=.12;return['medidor_ar']},d:'A central calcula o combustível pelo ar que entra. Leia o código.'},
{k:'lentaml',t:'injet quatro',n:2,q:['A lenta sobe e desce sozinha, vum, vum, vum.'],f(c){c.p.atuador_ml=.15;return['atuador_ml']},d:'Lenta oscilando sem código costuma ser o atuador da marcha lenta sujo.'},
{k:'bico',t:'injet quatro',n:2,q:['Falha na lenta e acima de três mil fica bom.'],f(c){const i=cilN(c.t);c.p['bico'+i]=.2;return['bico'+i]},d:'Tem faísca, tem compressão e mesmo assim falha? Bico injetor.'},
{k:'rot',t:'injet quatro',n:3,q:['Do nada apagou andando. Agora gira e não pega.'],f(c){c.p.sensor_rot=.03;return['sensor_rot']},d:'Sem sinal de rotação a central não solta faísca nem combustível. Leia o código.'}];
/* códigos de falha lidos pela luz da injeção */
export const CODIGO={sensor_temp:[14,'Sensor de temperatura da água, tensão baixa'],tps:[21,'Sensor da borboleta (TPS), tensão alta'],sonda:[13,'Sonda lambda sem variação'],medidor_ar:[73,'Medidor de massa de ar, sinal baixo'],sensor_rot:[19,'Sem sinal de rotação']};
export const CLIENTES=['Dona Célia','Seu Osvaldo','Marcão','Professora Ivone','Tonho da feira','Doutor Renato','Neide','Seu Agenor','Beto do táxi','Dona Lurdes','Claudinho','Seu Matias','Sandra','Padre Lino','Juarez','Dona Zuleica'];
export const ANUNCIO=['Parado há anos na garagem do avô. Vendo no estado.','Motor bom, lataria pede carinho.','Era do meu pai. Só para quem gosta.','Pega no tranco. Documento em dia.','Falta tempo, sobra ferrugem. Faço negócio.','Lataria boa, motor precisa de acerto.'];
