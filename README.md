# TrilhaFoco

Aplicação offline-first para organizar **habilidades**, **temas de estudo**, **desafios práticos**, **PDFs**, **vídeos do YouTube**, **materiais de apoio**, **cronômetro por tópico** e **estatísticas detalhadas de aprendizado**.

## Recursos

- **Habilidades e Tópicos**: organize trilhas de estudo com metas de tempo, status (`Pendente`, `Em progresso`, `Concluído`) e anotações.
- **Desafios Práticos**: defina desafios por intensidade (`Leve`, `Médio`, `Intenso`) e acompanhe a taxa de conclusão.
- **Materiais de Apoio Offline**:
  - Upload e leitura de arquivos **PDF** salvos localmente no dispositivo via IndexedDB.
  - Links do **YouTube** com reprodução incorporada.
  - Links externos e notas de resumo com marcação de revisão.
- **Cronômetro Resiliente**: modo cronômetro livre e foco 25 min baseado em timestamp real (`Date.now()`), com registro automático por tópico e lançamento manual.
- **Estatísticas Detalhadas**: ritmo diário, sequência de dias consecutivos, tempo por habilidade e por tópico, desempenho em desafios e histórico de sessões.
- **Backup JSON**: exporte e importe seus dados completos (incluindo PDFs) entre computador e celular.

## Desenvolvimento Local

```bash
npm install
npm run dev
```

## Publicar no GitHub e Gerar APK Android (Capacitor)

```bash
# 1. Gerar build de produção
npm run build

# 2. Instalar Capacitor e adicionar plataforma Android
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init TrilhaFoco com.trilhafoco.app --web-dir=dist
npx cap add android
npx cap sync android

# 3. Abrir no Android Studio para compilar o APK
npx cap open android
```
