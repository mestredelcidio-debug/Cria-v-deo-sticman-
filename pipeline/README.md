# Pipeline 3D aberto — Stickman cinematográfico

Esta pasta inicia uma segunda linha de produção para o projeto. O editor web existente (React/Vite/Canvas) permanece intacto. O objetivo é produzir um personagem 3D reutilizável, cenas controladas e montagem sincronizada com a narração, sem depender de créditos por geração.

## Arquitetura escolhida

1. **Blender** — personagem, roupas, rig segmentado, cenário, câmera, iluminação, animação e render 3D. O script inicial está em `blender/create_protagonist_v2.py`.
2. **ComfyUI** — camada opcional de IA para concept art, variações visuais, tratamento de imagens e geração de planos específicos. A aplicação é open source (GPL-3.0); cada modelo/peso tem licença própria.
3. **FFmpeg** — montagem final, mux do áudio original, cortes e exportação MP4.
4. **Whisper (opcional)** — transcrição e timestamps para transformar a narração em marcações de cena. A transcrição deve ser revisada antes de animar.

## O que já existe no repositório

O editor atual possui reprodução de áudio, legendas, timeline e exportação no navegador. O render atual é Canvas 2D; esta pipeline adiciona um fluxo 3D separado para não quebrar a produção existente.

## Primeiro teste: gerar o protagonista

Requisitos: Blender 4.x instalado.

1. Abra o Blender.
2. Vá em **Scripting** e abra `blender/create_protagonist_v2.py`.
3. Execute o script.
4. O script cria uma personagem humanoide estilizada com moletom grafite, calça cargo, tênis, materiais, câmera, iluminação, chão, armature e uma animação de caminhada simples.
5. Salva `protagonista_v2.blend` e tenta exportar `protagonista_v2.glb` na pasta de saída configurada no script.

**Limite desta primeira versão:** o rig é segmentado (peças vinculadas a ossos), não um rig de deformação muscular/tecido. É uma base funcional para validar proporções, roupa, câmera e pipeline; depois refinaremos malha, pesos, mãos, rosto, tecido e física.

## Instalação dos programas

- Blender: https://www.blender.org/download/
- ComfyUI: https://github.com/Comfy-Org/ComfyUI
- FFmpeg: https://ffmpeg.org/download.html
- Whisper (opcional): https://github.com/openai/whisper

ComfyUI manual (ambiente Python/PyTorch compatível):
```bash
git clone https://github.com/Comfy-Org/ComfyUI.git
cd ComfyUI
pip install -r requirements.txt
python main.py
```

O ComfyUI Desktop é a opção mais simples em Windows/macOS. A instalação de modelos é separada; não baixar modelos enormes automaticamente sem confirmar espaço em disco, VRAM e licença.

## Montagem de vídeo com narração original

Quando os renders estiverem prontos, use FFmpeg. Exemplo de mux sem reencodar o vídeo:
```bash
ffmpeg -i cena_renderizada.mp4 -i audio_discurso.mp3 -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -shortest filme_final.mp4
```

Para múltiplas cenas, primeiro montar uma lista de concatenação na ordem do roteiro; depois adicionar a narração original. Não acelerar nem cortar a narração sem uma decisão explícita.

## Regras de produção

- A narração é a fonte de verdade: cada frase recebe intervalo de tempo e ação visual correspondente.
- Manter o mesmo protagonista, roupa, materiais e escala em todas as cenas.
- Preferir animação 3D determinística no Blender para ações importantes; usar vídeo generativo como recurso opcional, não como dependência.
- Física real (colisão, gravidade, tecido/cabelo) precisa ser simulada no Blender; uma geração de vídeo por IA não equivale a física editável.
- Antes de usar comercialmente qualquer checkpoint, LoRA, textura, modelo 3D ou áudio, verificar a licença específica do asset.

## Render narrativo atual

O arquivo `blender/render_story.py` monta um primeiro animatic 3D de nove cenas baseado no mapa `scene-breakdown-nao-se-entregue.md`. Ele usa o protagonista V2, cenários e objetos construídos proceduralmente, poses e movimentos de câmera no Blender. O workflow do GitHub Actions renderiza os frames, converte para vídeo vertical 720×1280 e adiciona o áudio original `public/assets/audio_discurso.mp3` sem regravar a narração.

Execução local, após criar o personagem:

```bash
blender --background pipeline_output/protagonista_v2.blend --python pipeline/blender/render_story.py
ffmpeg -framerate 12 -start_number 1 -i pipeline_output/story_frames/frame_%04d.png \
  -vf "scale=720:1280:flags=lanczos,fps=24,format=yuv420p" \
  -c:v libx264 -preset veryfast -crf 20 pipeline_output/nao_se_entregue_silent.mp4
ffmpeg -i pipeline_output/nao_se_entregue_silent.mp4 -i public/assets/audio_discurso.mp3 \
  -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -shortest \
  pipeline_output/nao_se_entregue_final.mp4
```

**Estado visual honesto:** esta primeira renderização é um animatic 3D de blocking. As nove cenas têm cenários, enquadramentos e poses planejadas, mas o personagem ainda usa peças segmentadas; sentar, segurar objetos e caminhar ainda precisam de rig deformável, IK, contato de mãos/pés e revisão quadro a quadro. O MP4 só deve ser considerado entregue depois de o workflow terminar, validar o arquivo e a prévia ser inspecionada.

## Próximas etapas

- [ ] Validar visualmente o MP4 completo e corrigir erros de render.
- [ ] Refinar o rig para deformação contínua, controles IK e contato físico.
- [ ] Melhorar as ações de sentar, levantar, segurar fotografia, estudar e caminhar.
- [ ] Criar biblioteca de ações reutilizáveis e assets de cenário.
- [ ] Sincronizar os cortes com a transcrição e revisar cada ação contra a narração.
- [ ] Integrar ComfyUI/LTX como recurso opcional após escolher hardware/servidor e verificar licenças dos modelos.
- [ ] Importar o personagem e a timeline para o editor React/Three.js.
