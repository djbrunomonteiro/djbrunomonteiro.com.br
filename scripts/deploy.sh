#!/usr/bin/env bash
set -euo pipefail

VPS_ALIAS="${VPS_ALIAS:-minhavps2}"
REMOTE_DIR="${REMOTE_DIR:-/home/djbrunomonteiro.com.br/public_html}"
LOCAL_DIST_DIR="dist/site-pessoal/browser"

DRY_RUN=false
SKIP_BUILD=false

for arg in "$@"; do
  case "$arg" in
    --dry-run|-n)
      DRY_RUN=true
      ;;
    --skip-build)
      SKIP_BUILD=true
      ;;
    *)
      echo "Uso: $0 [--dry-run|-n] [--skip-build]" >&2
      exit 1
      ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_ROOT"

if ! command -v rsync >/dev/null 2>&1; then
  echo "Erro: 'rsync' não encontrado localmente. Instale com: sudo apt install rsync" >&2
  exit 1
fi

if [[ "$SKIP_BUILD" == false ]]; then
  echo "==> Gerando build de produção..."
  npm run build
fi

if [[ ! -d "$LOCAL_DIST_DIR" ]]; then
  echo "Erro: pasta de build não encontrada em '$LOCAL_DIST_DIR'." >&2
  exit 1
fi

echo "==> Verificando diretório remoto em ${VPS_ALIAS}:${REMOTE_DIR}..."
ssh "$VPS_ALIAS" "mkdir -p '$REMOTE_DIR'"

RSYNC_FLAGS=(
  -avz
  --delete
  --human-readable
  --stats
  --exclude='favicon.ico'
  --exclude='favicon.*'
  --exclude='app-ads.txt'
  --filter='P .well-known/'
  --filter='P .htaccess'
)

if [[ "$DRY_RUN" == true ]]; then
  RSYNC_FLAGS+=(--dry-run)
  echo "==> Modo simulação (--dry-run): nenhuma alteração será gravada na VPS."
fi

echo "==> Enviando arquivos para ${VPS_ALIAS}:${REMOTE_DIR}..."
rsync "${RSYNC_FLAGS[@]}" -e ssh "${LOCAL_DIST_DIR}/" "${VPS_ALIAS}:${REMOTE_DIR}/"

if [[ "$DRY_RUN" == true ]]; then
  echo "==> Simulação concluída."
else
  echo "==> Deploy concluído com sucesso! (favicon preservado)"
fi
