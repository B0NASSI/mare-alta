export const MOTOR_DE={besouro:'boxer',kombi:'boxer',opala:'seis',caravan:'seis',omega:'injet',suprema:'injet',kadett:'quatro',f147:'ohc',corcel:'ohv',delrey:'ohv',palio:'quatro',marea:'cinco'};
export const INJ=t=>t=='injet'||t=='quatro'||t=='cinco';
/* transversal na frente; tração dianteira */
export const TRANS=t=>t=='quatro'||t=='cinco'||t=='ohc';
export const DIANT=t=>TRANS(t)||t=='ohv';
/* [fundo do conta-giros, começo da faixa vermelha] */
export const GIRO={boxer:[6000,4800],seis:[6500,5400],injet:[6500,5400],quatro:[7500,6200],ohc:[7000,5900],ohv:[6500,5400],cinco:[8000,6600]};
export const NCIL={ohc:4,ohv:4,cinco:5,quatro:4,boxer:4,seis:6,injet:6};
export const ORDEM={boxer:[1,4,3,2],seis:[1,5,3,6,2,4],injet:[1,5,3,6,2,4],quatro:[1,3,4,2],ohc:[1,3,4,2],ohv:[1,3,4,2],cinco:[1,2,4,5,3]};
// valores de serviço usados pelo jogo; tol = tolerância
export const REG={
boxer:{ponto:7.5,tolP:2,plat:.40,tolG:.05,valv:.12,tolV:.03,lenta:850,tolL:80,comp:[100,130],vac:[15,19]},
seis:{ponto:4,tolP:2,plat:.40,tolG:.05,valv:null,lenta:700,tolL:70,comp:[120,150],vac:[17,21]},
injet:{ponto:null,plat:null,valv:null,lenta:800,tolL:90,comp:[140,170],vac:[17,21]},
quatro:{ponto:null,plat:null,valv:null,lenta:850,tolL:90,comp:[150,180],vac:[17,21]},
ohc:{ponto:10,tolP:2,plat:.40,tolG:.05,valv:null,lenta:850,tolL:80,comp:[130,160],vac:[16,20]},
ohv:{ponto:8,tolP:2,plat:.40,tolG:.05,valv:.20,tolV:.04,lenta:800,tolL:80,comp:[130,160],vac:[16,20]},
cinco:{ponto:null,plat:null,valv:null,lenta:820,tolL:90,comp:[160,190],vac:[17,21]}};
export const VARIANTE={besouro:'boxer',kombi:'boxer1600',opala:'seis250s',caravan:'seis',omega:'injet',suprema:'injet',kadett:'quatro',f147:'ohc',corcel:'ohv',delrey:'ohvdr',palio:'quatro10',marea:'cinco'};
const RK={...REG.boxer,valv:.15,comp:[110,140]};
const R2={...REG.seis,ponto:8,valv:.22,tolV:.04};
export const reg=c=>c.mod=='kombi'?RK:c.mod=='opala'?R2:REG[c.t];
export const NOME={besouro:'Besouro 1300 (1975)',kombi:'Corujinha 1500 (1974)',opala:'Opalão 250-S (1976)',caravan:'Caravana 4.1 (1976)',omega:'Omegão 4.1 CD (1995)',suprema:'Supremona 4.1 CD (1995)',kadett:'Kadetão GSi 2.0 (1993)',f147:'Fiat 147 L 1.3 (1979)',corcel:'Corcel II L 1.6 (1982)',delrey:'Del Rey Ghia 1.6 (1985)',palio:'Palio EDX 1.0 (1997)',marea:'Marea HLX 2.0 20V (1999)'};
export const VALOR={besouro:26000,kombi:42000,opala:68000,caravan:62000,omega:58000,suprema:64000,kadett:42000,f147:24000,corcel:26000,delrey:25000,palio:16000,marea:30000};
export const PRECO={filtro:35,carburador:420,coletor:260,distribuidor:280,tampa_dist:45,rotor:20,bobina:120,vela:18,cabo:22,correia:30,dinamo:320,alternador:380,polia:90,capela:260,bomba_comb:95,tampa_valv_d:40,tampa_valv_e:40,tampa_valv:70,balancim_d:180,balancim_e:180,balancins:320,cabecote_d:780,cabecote_e:780,cabecote:1450,escapamento:340,platinado:28,condensador:16,ventoinha:110,bomba_agua:140,radiador:480,filtro_oleo:28,tubo_ar:80,corpo_borb:390,tps:130,atuador_ml:190,flauta:210,bico:165,sensor_temp:55,sensor_rot:140,sonda:220,medidor_ar:640,embreagem:380,volante:240,carter:150,bomba_oleo:190,pistao:190,bronzinas:160,virabrequim:900,carcaca:1100,'#oleo':95,'#agua':45,'#fluido':50,'#pastilha':110,'#disco':190,'#lona':95,'#amort_d':260,'#amort_t':230,'#alinha':60};
export const base=id=>id.replace(/\d+$/,'');
const R=Math.random,pick=a=>a[R()*a.length|0];
const cilN=t=>1+(R()*NCIL[t]|0);
/* defeitos: q = fala do cliente, f = estraga, a = peças culpadas, dica do mestre */
export const FALHAS=[
{k:'vela',t:'boxer seis ohv ohc injet quatro cinco',n:1,q:['Tá falhando, parece que anda com um cilindro a menos.','Treme parado no sinal e perdeu força na subida.'],f(c){const i=cilN(c.t);c.p['vela'+i]=.12;return['vela'+i]},d:'Com o motor ligado, cancele um cilindro por vez. No que não mudar nada, está o problema.'},
/* fluidos, freios, suspensão e embreagem ('#' = não é peça do motor) */
{k:'oleo',t:'boxer seis ohv ohc injet quatro cinco',n:1,q:['O óleo está preto e grosso, faz tempo que não troco.','Nem lembro quando foi a última troca de óleo.'],f(c){c.fl.oleo={n:.42,q:.12};return['#oleo']},d:'Puxe a vareta em Motor, Fluidos. Óleo preto e baixo pede troca, não só completar.'},
{k:'aguaf',t:'seis ohv ohc injet quatro cinco',n:1,q:['Ferveu na subida da serra. Completei com água da torneira.','A água saiu marrom do radiador.'],f(c){c.fl.agua={n:.35,q:.12};return['#agua']},d:'Olhe a cor e o nível da água em Motor, Fluidos.'},
{k:'pedal',t:'boxer seis ohv ohc injet quatro cinco',n:1,q:['O pedal do freio está mole, vai quase no fundo.','Desci a serra e o freio sumiu.'],f(c){c.fl.freio.q=.1;return['#fluido']},d:'Pedal mole é fluido velho ou ar no sistema. Troque e faça a sangria.'},
{k:'pastilha',t:'boxer seis ohv ohc injet quatro cinco',n:1,q:['Quando freio ele chia feito trem.','Demora demais para parar, dá medo.'],f(c){c.ch.pastilha=.12;return['#pastilha']},d:'Tire a roda da frente e meça o que sobrou do material de freio.'},
{k:'discoe',t:'seis ohv ohc injet quatro cinco',n:2,q:['O volante treme todo quando eu freio na estrada.'],f(c){c.ch.disco=.85;c.ch.emp=1;return['#disco']},d:'Treme só ao frear: disco empenado. Se ainda tiver espessura, a retífica resolve.'},
{k:'lona',t:'boxer seis ohv ohc injet quatro cinco',n:1,q:['O freio de mão não segura nem na garagem.'],f(c){c.ch.lona=.12;return['#lona']},d:'Freio de mão trabalha nas rodas de trás. Olhe lá.'},
{k:'amd',t:'boxer seis ohv ohc injet quatro cinco',n:1,q:['Passa numa lombada e fica balançando igual barco.','A frente mergulha quando eu freio.'],f(c){c.ch.amort_d=.15;return['#amort_d']},d:'Empurre o carro para baixo e solte. Se quicar, é amortecedor.'},
{k:'amt',t:'boxer seis ohv ohc injet quatro cinco',n:1,q:['Com gente atrás ele quica na estrada de terra.'],f(c){c.ch.amort_t=.15;return['#amort_t']},d:'Empurre a traseira e solte. Se quicar, é amortecedor.'},
{k:'alinha',t:'boxer seis ohv ohc injet quatro cinco',n:1,q:['Solto o volante e ele puxa para o lado.','Está comendo pneu só de um lado.'],f(c){c.ch.al=pick([-6,-5,5,6]);return['#alinha']},d:'Puxa para o lado e come pneu: alinhamento.'},
{k:'embr',t:'boxer seis ohv ohc injet quatro cinco',n:2,q:['Eu acelero, o motor grita e o carro não anda.','Na subida sobe o giro, cheira a queimado e nada.'],f(c){c.p.embreagem=.15;return['embreagem']},d:'Giro sobe e a velocidade não: embreagem patinando. Fica atrás do motor.'},
{k:'vaza',t:'seis ohv ohc injet quatro cinco',n:2,q:['Está pingando óleo na garagem, minha mulher já reclamou.'],f(c){c.p.carter=.2;c.fl.oleo={n:.4,q:.5};return['carter','#oleo']},d:'Olhe o cárter por baixo. Depois de consertar, ponha óleo novo.'},
{k:'bombaol',t:'boxer seis ohv ohc injet quatro cinco',n:3,x:250,q:['A luz do óleo acende, mas o óleo está no nível.'],f(c){c.p.bomba_oleo=.15;return['bomba_oleo']},d:'Meça a pressão do óleo em Diagnóstico. Nível certo e pressão baixa, sem batida: bomba.'},
{k:'aneis',t:'boxer seis ohv ohc injet quatro cinco',n:3,x:500,q:['Solta fumaça azul e bebe um litro de óleo por semana.','Ficou fraco e enfumaça tudo quando acelero.'],f(c){const a=cilN(c.t),b=a%NCIL[c.t]+1;c.p['pistao'+a]=.4;c.p['pistao'+b]=.44;return['pistao'+a,'pistao'+b]},d:'Compressão baixa que melhora com óleo no cilindro: anéis. Vai ter que abrir o motor.'},
{k:'bronz',t:'boxer seis ohv ohc injet quatro cinco',n:3,x:700,q:['Tem uma batida grossa lá embaixo, toc, toc, toc.','Andei sem óleo e agora está batendo.'],f(c){c.p.bronzinas=.14;c.p.virabrequim=.42;return['bronzinas','virabrequim']},d:'Batida grossa e pressão de óleo baixa: bronzina. Abra embaixo e meça o virabrequim também.'},
{k:'retif',t:'boxer seis ohv ohc injet quatro cinco',n:4,x:900,q:['Esse motor rodou a vida inteira e está sem força nenhuma. Quero fazer ele inteiro.'],f(c){const o=[];for(let i=1;i<=NCIL[c.t];i++){c.p['pistao'+i]=.23+R()*.1;o.push('pistao'+i)}c.p.bronzinas=.35;o.push('bronzinas');return o},d:'Compressão baixa em todos os cilindros. Abra, meça e mande para a retífica.'},
{k:'cabo',t:'boxer seis ohv ohc injet quatro',n:1,q:['Em dia de chuva falha, no seco melhora um pouco.','Dá uns trancos quando acelero.'],f(c){const i=cilN(c.t);c.p['cabo'+i]=.15;return['cabo'+i]},d:'A vela pode estar boa. Se o cilindro não tem faísca, olhe o cabo.'},
{k:'bobcil',t:'cinco',n:2,q:['Acendeu a luz da injeção e ele treme inteiro. Já me falaram que é coisa cara.'],f(c){c.p.bobina=.14;return['bobina']},d:'Aqui cada vela tem a sua bobina. Faísca fraca sem cabo para culpar: olhe as bobinas.'},
{k:'plat',t:'boxer seis ohv ohc',n:1,q:['Custa a pegar de manhã e falha em alta.','Morreu na rua, esperou e pegou de novo.'],f(c){c.p.platinado=.18;c.aj.plat=.3;return['platinado']},d:'Faísca fraca em todos os cilindros vem de antes da tampa do distribuidor. Abra e olhe o platinado.'},
{k:'cond',t:'boxer seis ohv ohc',n:2,q:['Dá uns estouros e a faísca anda fraquinha, já troquei as velas.','Troquei o platinado faz um mês e já queimou.'],f(c){c.p.condensador=.1;c.p.platinado=.45;return['condensador','platinado']},d:'Platinado que queima rápido tem culpado: o condensador.'},
{k:'bobina',t:'boxer seis ohv ohc injet quatro cinco',n:2,q:['Esquenta e morre. Depois que esfria, pega.','Falha tudo quando pega estrada.'],f(c){c.p.bobina=.13;return['bobina']},d:'Faísca fraca em todos, com platinado bom? Bobina.'},
{k:'tampa',t:'boxer seis ohv ohc',n:2,q:['Depois que lavei o motor não ficou mais bom.','Falha embaralhada, uma hora é um cilindro, outra hora é outro.'],f(c){c.p.tampa_dist=.14;return['tampa_dist']},d:'Tampa trincada deixa a faísca fugir. Tire e olhe por dentro.'},
{k:'carb',t:'boxer seis ohv ohc',n:1,q:['Acelero e ele engasga, parece que vai morrer.','Não segura a lenta, tenho que ficar no pedal.'],f(c){c.p.carburador=.3;c.aj.mist=-.38;c.aj.lenta*=.9;return['carburador']},d:'Giclê sujo empobrece a mistura. Limpe o carburador e depois regule.'},
{k:'rico',t:'boxer seis ohv ohc',n:1,q:['Tá bebendo demais e fumando preto.','Cheiro forte de gasolina e vela preta.'],f(c){c.aj.mist=.62;c.p.filtro=.2;return['filtro']},d:'Fumaça preta é gasolina sobrando. Veja o filtro de ar e a mistura.'},
{k:'bomba',t:'boxer seis ohv ohc',n:1,q:['Na subida ele apaga, no plano vai.','Anda um pouco e morre como se faltasse gasolina.'],f(c){c.p.bomba_comb=.2;return['bomba_comb']},d:'Teste a pressão de combustível. Diafragma da bomba resseca.'},
{k:'dinamo',t:'boxer seis ohv ohc injet quatro cinco',n:1,q:['A bateria arria de um dia pro outro. A luz vermelha fica acesa.','Farol fraco e já troquei a bateria.'],f(c){const p=c.t=='boxer'?'dinamo':'alternador';c.p[p]=.15;c.p.correia=.5;c.bat=.35;return[p]},d:'Meça a carga com o motor ligado. Bateria nova não resolve gerador ruim.'},
{k:'correia',t:'boxer seis ohv ohc injet quatro cinco',n:1,q:['Tá gritando quando ligo de manhã.','Chiado na frente do motor quando acelero.'],f(c){c.p.correia=.12;return['correia']},d:'Chiado que acompanha o giro na partida é correia.'},
{k:'valvulas',t:'boxer ohv',n:1,q:['Tá batendo tec-tec-tec, igual máquina de costura.','Um barulhinho metálico que aumenta quando acelero.'],f(c){c.aj.valv[R()*4|0]=.32;c.aj.valv[R()*4|0]=.27;return[]},d:'Tec-tec na metade da rotação é folga de válvula. Regule com o motor frio.'},
{k:'valvpresa',t:'boxer',n:2,q:['Perdeu força e na lenta fica capenga, mas não faz barulho nenhum.'],f(c){const i=pick([0,2]);c.aj.valv[i]=0;return[]},d:'Motor quieto demais também é defeito. Meça a compressão e confira a folga da válvula.'},
{k:'pastval',t:'ohc',n:3,q:['Tá com um tec-tec na tampa que não some nem quente.'],f(c){c.p.balancins=.2;return['balancins']},d:'O barulho vem de cima. Nesse motor a folga é acertada com pastilhas debaixo do comando. Olhe esse conjunto.'},
{k:'tucho',t:'seis injet quatro cinco',n:3,q:['Tá com um tec-tec na tampa que não some nem quente.'],f(c){c.p.balancins=.2;return['balancins']},d:'Nesse motor a folga não se acerta com lâmina. Olhe o conjunto que abre as válvulas.'},
{k:'junta',t:'seis ohv ohc injet quatro cinco',n:3,q:['Baixa água, sai fumaça branca e o óleo ficou cor de café com leite.'],f(c){c.p.cabecote=.18;return['cabecote']},d:'Óleo com água e compressão baixa em cilindros vizinhos: junta do cabeçote.'},
{k:'cabvw',t:'boxer',n:3,q:['Perdeu a força de um lado só, e o mecânico anterior já trocou tudo de elétrica.'],f(c){const p=pick(['cabecote_d','cabecote_e']);c.p[p]=.28;return[p]},d:'Compressão baixa em dois cilindros do mesmo lado: cabeçote.'},
{k:'escape',t:'boxer seis ohv ohc injet quatro cinco',n:1,q:['Virou um avião, o vizinho já reclamou.','Tá soprando e estourando quando tiro o pé.'],f(c){c.p.escapamento=.12;return['escapamento']},d:'Ouça de onde vem o ronco. Escape furado estoura na redução.'},
{k:'agua',t:'seis ohv ohc injet quatro cinco',n:2,q:['O ponteiro da temperatura sobe no trânsito.','Pinga água na frente do motor.'],f(c){c.p.bomba_agua=.18;return['bomba_agua']},d:'Olhe a bomba de água e o radiador antes de culpar o motor.'},
{k:'radiador',t:'seis ohv ohc injet quatro cinco',n:2,q:['Em estrada vai bem, parado no trânsito ferve.'],f(c){c.p.radiador=.2;return['radiador']},d:'Radiador entupido não dá conta no trânsito.'},
{k:'ponto',t:'boxer seis ohv ohc',n:1,q:['Bate pino na subida que dá dó.','Mexeram nele e ficou grilando.'],f(c){c.aj.ponto+=9;return[]},d:'Grilando na subida: ponto adiantado. Lâmpada estroboscópica nele.'},
{k:'atras',t:'boxer seis ohv ohc',n:1,q:['Ficou manco, esquenta e não anda nada.'],f(c){c.aj.ponto-=9;return[]},d:'Sem força e quente, sem falhar cilindro: confira o ponto.'},
{k:'temp',t:'injet quatro cinco',n:2,q:['A luz da injeção acendeu e de manhã custa a pegar.','Tá gastando muito e a luz amarela acendeu.'],f(c){c.p.sensor_temp=.1;return['sensor_temp']},d:'Leia o código antes de trocar qualquer peça.'},
{k:'tps',t:'injet quatro cinco',n:2,q:['Dá um buraco quando piso no acelerador.','Acelera sozinho às vezes, luz da injeção acesa.'],f(c){c.p.tps=.1;return['tps']},d:'Buraco na retomada com luz acesa: leia o código.'},
{k:'sonda',t:'injet quatro cinco',n:2,q:['O consumo dobrou e o escape cheira forte.'],f(c){c.p.sonda=.1;return['sonda']},d:'Consumo alto com o resto bom: sonda. O código confirma.'},
{k:'maf',t:'injet quatro cinco',n:3,q:['Morre quando paro no sinal e ficou sem força.'],f(c){c.p.medidor_ar=.12;return['medidor_ar']},d:'A central calcula o combustível pelo ar que entra. Leia o código.'},
{k:'lentaml',t:'injet quatro cinco',n:2,q:['A lenta sobe e desce sozinha, vum, vum, vum.'],f(c){c.p.atuador_ml=.15;return['atuador_ml']},d:'Lenta oscilando sem código costuma ser o atuador da marcha lenta sujo.'},
{k:'bico',t:'injet quatro cinco',n:2,q:['Falha na lenta e acima de três mil fica bom.'],f(c){const i=cilN(c.t);c.p['bico'+i]=.2;return['bico'+i]},d:'Tem faísca, tem compressão e mesmo assim falha? Bico injetor.'},
{k:'rot',t:'injet quatro cinco',n:3,q:['Do nada apagou andando. Agora gira e não pega.'],f(c){c.p.sensor_rot=.03;return['sensor_rot']},d:'Sem sinal de rotação a central não solta faísca nem combustível. Leia o código.'}];
/* códigos de falha lidos pela luz da injeção */
export const CODIGO={sensor_temp:[14,'Sensor de temperatura da água, tensão baixa'],tps:[21,'Sensor da borboleta (TPS), tensão alta'],sonda:[13,'Sonda lambda sem variação'],medidor_ar:[73,'Medidor de massa de ar, sinal baixo'],sensor_rot:[19,'Sem sinal de rotação'],bobina:[42,'Bobina de ignição, circuito falhando']};
export const CLIENTES=['Dona Célia','Seu Osvaldo','Marcão','Professora Ivone','Tonho da feira','Doutor Renato','Neide','Seu Agenor','Beto do táxi','Dona Lurdes','Claudinho','Seu Matias','Sandra','Padre Lino','Juarez','Dona Zuleica'];
export const ANUNCIO=['Parado há anos na garagem do avô. Vendo no estado.','Motor bom, lataria pede carinho.','Era do meu pai. Só para quem gosta.','Pega no tranco. Documento em dia.','Falta tempo, sobra ferrugem. Faço negócio.','Lataria boa, motor precisa de acerto.'];
