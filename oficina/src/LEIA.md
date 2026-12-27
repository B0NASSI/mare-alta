Fonte da Oficina de Antigos. Para gerar `../jogo.js`:

    npm i three@0.188 esbuild
    npx esbuild main.js --bundle --minify --format=iife --target=safari15 --outfile=../jogo.js
- `tuning.js`: peças, visual, dinamômetro, arrancada, encontro e pedidos de preparação.
