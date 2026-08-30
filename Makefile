NAME      := hormidev-qr-tool
IMAGE     := hormidev/qr-tool:local
PORT      ?= 8080
DOCKER    := docker

GREEN     := \033[0;32m
CYAN      := \033[0;36m
RESET     := \033[0m

.DEFAULT_GOAL := all

.PHONY: all build up down restart logs status validate clean fclean re help

all: up

## Construye la imagen local del servidor web.
build:
	@printf "$(CYAN)▶ Construyendo $(IMAGE)...$(RESET)\n"
	@$(DOCKER) build -t $(IMAGE) .

## Arranca la aplicación en el puerto elegido.
up: build
	@$(DOCKER) rm -f $(NAME) >/dev/null 2>&1 || true
	@$(DOCKER) run -d --name $(NAME) -p $(PORT):80 $(IMAGE) >/dev/null
	@printf "$(GREEN)✓ Disponible en http://localhost:$(PORT)$(RESET)\n"

## Detiene el contenedor sin eliminarlo.
down:
	@$(DOCKER) stop $(NAME) >/dev/null 2>&1 || true
	@printf "$(CYAN)■ Contenedor detenido$(RESET)\n"

## Reinicia el contenedor conservando la imagen.
restart: down
	@$(DOCKER) start $(NAME) >/dev/null
	@printf "$(GREEN)↻ Disponible en http://localhost:$(PORT)$(RESET)\n"

## Sigue la salida del servidor Nginx.
logs:
	@$(DOCKER) logs -f $(NAME)

## Muestra el estado del contenedor.
status:
	@$(DOCKER) ps -a --filter name=^/$(NAME)$$

## Ejecuta validaciones sin instalar dependencias.
validate:
	@./scripts/validate.sh

## Elimina únicamente el contenedor del proyecto.
clean:
	@$(DOCKER) rm -f $(NAME) >/dev/null 2>&1 || true
	@printf "$(CYAN)⌫ Contenedor eliminado$(RESET)\n"

## Elimina el contenedor y la imagen local del proyecto.
fclean: clean
	@$(DOCKER) image rm $(IMAGE) >/dev/null 2>&1 || true
	@printf "$(CYAN)⌫ Imagen eliminada$(RESET)\n"

## Reconstruye todo desde cero.
re: fclean all

## Lista los objetivos de uso habitual.
help:
	@printf "$(GREEN)HormiDev QR Tool$(RESET)\n"
	@printf "  make              Construir y arrancar\n"
	@printf "  make up PORT=9090 Arrancar en otro puerto\n"
	@printf "  make down         Detener\n"
	@printf "  make restart      Reiniciar\n"
	@printf "  make logs         Ver logs\n"
	@printf "  make status       Ver estado\n"
	@printf "  make validate     Ejecutar comprobaciones\n"
	@printf "  make clean        Borrar contenedor\n"
	@printf "  make fclean       Borrar contenedor e imagen\n"
	@printf "  make re           Reconstruir desde cero\n"
