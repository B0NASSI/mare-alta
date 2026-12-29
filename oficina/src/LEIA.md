Fonte da Mecânica Real. Para gerar `../jogo.js`:

    npm i three@0.188 esbuild
    npx esbuild main.js --bundle --minify --format=iife --loader:.bin=binary --target=safari15 --outfile=../jogo.js
- `tuning.js`: peças, visual, dinamômetro, arrancada, encontro e pedidos de preparação.
- `mecanica.js`: fluidos (`c.fl`), freios, suspensão e alinhamento (`c.ch`), medidas e retífica (`c.ret`, `c.med`). Tudo opcional: carro salvo antes disso nasce em ordem. Ids com `#` (`#oleo`, `#pastilha`...) não são peças do motor e passam por `val()`.
- `engines.js`: pistões, bronzinas, virabrequim, cárter, volante e embreagem agora são peças que saem (`internosLinha`, `embVol`).
- Motores: `boxer`, `seis`, `injet`, `quatro` (Kadett, com medidor de massa de ar), `mpi` (Palio, com sensor MAP), `ohc` (147), `ohv` (Corcel e Del Rey) e `cinco` (Marea). Carros novos entram em `CARS`/`CAR_INFO` (cars.js) e nas tabelas de dados.js, motor.js, pista.js e tuning.js.
- Modo Realista (`S.real`): `real.js` (estado `c.rl`, desgaste, efeitos e defeitos), `banca.js` (telas: correia dentada, instrumentos, câmbio, elétrica, revisão, configurações), `cambio3d.js`, `trem.js` (embreagem, câmbio e pneus) e `circuito.js`. No Normal nada disso é aplicado. `S.embP` = embreagem no pé.
- `copia.js`: código de salvamento `MR1:` (copiar, arquivo, carregar). O jogo trocado fica em `oficina-antes`. Mudou o formato do save? Mantenha a leitura de códigos antigos.
- Diesel: `sc111`, `sc113`, `fnm`, `om352`, `mwm4` e `mwm3` (Scania L 111 e T 113 H, FNM D-11000, Mercedes 1113, F-4000 e Valmet 65). `DIESEL(t)`, `TURBO(t)` e `V24(t)` em dados.js separam o que muda: sem vela nem platinado, bomba injetora, canos, bicos, ar na linha (`c.ar`) e sangria. Desenhos em pesados1.js, pesados2.js e diesel3d.js.
- Roda com tamanho próprio guarda o raio em `userData.R`.
- Relação final (`tn.rel`, `REL`, `relacao`) e `ganho()` em tuning.js: a embreagem e a relação automática acompanham a potência da preparação. `gira` e `saida` em pista.js: inércia do motor pesado e marcha de saída do caminhão.
- Ronco do FNM: base do `sc113` (gravação) com pancada (`BKF`) e lata que ressoa (`LTF`) calculadas por cima.
- `scanias.js`: Scania P93 com caçamba e cavalo 4x2 (motor `p93`, derivado do `sc113`).
- `flutter.bin`: gravação do turbo flutter enviada pelo dono do jogo (PCM 16 bits, 32 kHz, mono).
- `diesel.bin`: ciclos de motor diesel de seis cilindros gravados de verdade (mu-law 8 bits, 24 kHz), usados por `fnm`, `sc111` e `sc113`. `CAB` em motor.js diz onde fica cada trecho e `am` em `TIPOS` diz como cada motor mistura. A fase do virabrequim escolhe a posição na gravação.

## Créditos das gravações

Trechos do acervo ESC-50 (K. J. Piczak, CC BY-NC 3.0, github.com/karolpiczak/ESC-50), cortados, filtrados, alinhados por ciclo e misturados:

- "big crane idle", de Yuval, freesound.org/people/Yuval/sounds/209992 (CC BY 3.0)
- "Diesel Engine Rattle", de Stevious42, freesound.org/people/Stevious42/sounds/259622 (CC BY 3.0)
- "engine3_idle_loop", de ReadeOnly, freesound.org/people/ReadeOnly/sounds/186940 (CC0)
