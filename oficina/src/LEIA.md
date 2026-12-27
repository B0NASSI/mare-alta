Fonte da Oficina de Antigos. Para gerar `../jogo.js`:

    npm i three@0.188 esbuild
    npx esbuild main.js --bundle --minify --format=iife --target=safari15 --outfile=../jogo.js
- `tuning.js`: peças, visual, dinamômetro, arrancada, encontro e pedidos de preparação.
- `mecanica.js`: fluidos (`c.fl`), freios, suspensão e alinhamento (`c.ch`), medidas e retífica (`c.ret`, `c.med`). Tudo opcional: carro salvo antes disso nasce em ordem. Ids com `#` (`#oleo`, `#pastilha`...) não são peças do motor e passam por `val()`.
- `engines.js`: pistões, bronzinas, virabrequim, cárter, volante e embreagem agora são peças que saem (`internosLinha`, `embVol`).
