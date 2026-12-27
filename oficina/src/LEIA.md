Fonte da Mecânica Real. Para gerar `../jogo.js`:

    npm i three@0.188 esbuild
    npx esbuild main.js --bundle --minify --format=iife --target=safari15 --outfile=../jogo.js
- `tuning.js`: peças, visual, dinamômetro, arrancada, encontro e pedidos de preparação.
- `mecanica.js`: fluidos (`c.fl`), freios, suspensão e alinhamento (`c.ch`), medidas e retífica (`c.ret`, `c.med`). Tudo opcional: carro salvo antes disso nasce em ordem. Ids com `#` (`#oleo`, `#pastilha`...) não são peças do motor e passam por `val()`.
- `engines.js`: pistões, bronzinas, virabrequim, cárter, volante e embreagem agora são peças que saem (`internosLinha`, `embVol`).
- Motores: `boxer`, `seis`, `injet`, `quatro` (Kadett, com medidor de massa de ar), `mpi` (Palio, com sensor MAP), `ohc` (147), `ohv` (Corcel e Del Rey) e `cinco` (Marea). Carros novos entram em `CARS`/`CAR_INFO` (cars.js) e nas tabelas de dados.js, motor.js, pista.js e tuning.js.
- Modo Realista (`S.real`): `real.js` (estado `c.rl`, desgaste, efeitos e defeitos), `banca.js` (telas: correia dentada, instrumentos, câmbio, elétrica, revisão, configurações), `cambio3d.js`, `trem.js` (embreagem, câmbio e pneus) e `circuito.js`. No Normal nada disso é aplicado. `S.embP` = embreagem no pé.
- `copia.js`: código de salvamento `MR1:` (copiar, arquivo, carregar). O jogo trocado fica em `oficina-antes`. Mudou o formato do save? Mantenha a leitura de códigos antigos.
