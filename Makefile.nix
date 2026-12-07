# Usage:
# make -f Makefile.nix [command]
# setup_all          # setup all the components
# refresh_all        # refresh all the components
# make setup_api     # build the Laravel backend
# make refresh_api   # clear and reload the Laravel backend
# make optimize_api  # cache and freeze the Laravel backend for better performance
# make restart_fpm   # restart the PHP-FPM server
# make setup_web     # build the React frontend
# make refresh_web   # refresh the React frontend
# make git_clean     # use git to remove all untracked files - DANGER!
# make compose_up    # bring up the docker compose network
# make compose_down  # bring down the docker compose network

.PHONY: setup_all refresh_all setup_api refresh_api optimize_api setup_web refresh_web git_clean compose_up compose_down queue_work

# Environment selection: use `make -f Makefile.nix ENV=dev` for development with hot reloading
ifeq ($(ENV),dev)
COMPOSE_FLAGS := -f docker-compose.yml -f docker-compose.dev.yml
else
COMPOSE_FLAGS := -f docker-compose.yml
endif

setup_all: setup_api setup_web

refresh_all: refresh_api refresh_web

setup_api:
	cp api/.env.example api/.env --preserve=all
	cd api && composer install --prefer-dist
	php api/artisan key:generate
	php api/artisan migrate:fresh --seed
	php api/artisan lighthouse:ide-helper
	php api/artisan lighthouse:print-schema --write
	touch api/storage/logs/laravel.log
	touch api/storage/logs/jobs.log
	docker compose exec -w "/home/site/wwwroot/api" webserver sh -c "chown -R www-data:www-data storage"
	docker compose exec -w "/home/site/wwwroot/api" webserver sh -c "chmod -R a+r,a+w storage bootstrap/cache"
	docker compose exec -w "/home/site/wwwroot/api" webserver sh -c "php artisan optimize:clear"

refresh_api:
	cd api && composer install --prefer-dist
	docker compose exec -w "/home/site/wwwroot/api" webserver sh -c "php artisan optimize:clear"
	php api/artisan migrate
	php api/artisan lighthouse:ide-helper
	php api/artisan lighthouse:print-schema --write
	docker compose exec webserver sh -c "pkill -o -USR2 php-fpm"

optimize_api:
	docker compose exec -w "/home/site/wwwroot/api" webserver sh -c "php artisan optimize"
	docker compose exec webserver sh -c "pkill -o -USR2 php-fpm"

restart_fpm:
	docker compose exec webserver sh -c "pkill -o -USR2 php-fpm"

setup_web:
	cp apps/web/.env.example apps/web/.env --preserve=all
	pnpm install
	pnpm run dev:fresh

refresh_web:
	pnpm install
	pnpm run dev

git_clean:
	sudo git clean -xdf

compose_up:
	docker compose $(COMPOSE_FLAGS) up --detach

compose_down:
	docker compose $(COMPOSE_FLAGS) down

queue_work:
	docker compose exec webserver sh -c "runuser -u www-data -- php /home/site/wwwroot/api/artisan queue:work --queue=default,default-low"

reverb-start:
	docker compose exec webserver sh -c "runuser -u www-data -- php /home/site/wwwroot/api/artisan reverb:start"
