SHELL := /bin/sh

# Load local secrets such as WORKER_URL and WORKER_TOKEN when present.
-include .env
export

GRADLE ?= ./gradlew
NPM ?= npm

ANDROID_IMAGE ?= ghcr.io/cirruslabs/android-sdk:35
ANDROID_DEV ?= android/dev.sh
ANDROID_RUN = SELFDROP_ANDROID_IMAGE=$(ANDROID_IMAGE) $(ANDROID_DEV)

DESKTOP_DIR ?= $(HOME)/.local/share/applications
ICON_DIR ?= $(HOME)/.local/share/icons/hicolor/scalable/apps
DESKTOP_FILE ?= $(DESKTOP_DIR)/io.selfdrop.Selfdrop.desktop
DESKTOP_ICON ?= $(ICON_DIR)/io.selfdrop.Selfdrop.svg
JAVA ?= $(shell command -v java)
SERVICE_DIR ?= $(HOME)/.config/systemd/user
SERVICE_FILE ?= $(SERVICE_DIR)/selfdrop.service
CLI_BIN ?= $(HOME)/.local/bin

TAILWIND_VERSION ?= 4.3.3
TAILWIND_INPUT ?= tailwind/input.css
TAILWIND_OUTPUT ?= src/main/resources/static/css/style.css
TAILWIND_CACHE ?= $(HOME)/.cache/selfdrop/tailwind-$(TAILWIND_VERSION)

.DEFAULT_GOAL := help

.PHONY: help tailwind-deps css css-watch build test check run dev jar desktop desktop-install desktop-uninstall \
	service-install service-uninstall image image-full clean clean-data clean-tailwind \
	android-image android-build android-release android-test android-lint android-install android-clean android-shell \
	cli-install

## Show the available targets.
help:
	@echo "Selfdrop"
	@echo ""
	@echo "Usage: make <target>"
	@echo ""
	@echo "  make css             Regenerate the committed Tailwind CSS file"
	@echo "  make css-watch       Regenerate CSS while editing templates or app.js"
	@echo "  make build           Compile, test, and assemble the application"
	@echo "  make test            Run the test suite"
	@echo "  make check           Alias for test"
	@echo "  make run             Start the application on http://localhost:8080/"
	@echo "  make dev             Run css-watch and the application together"
	@echo "  make jar             Build the runnable jar used by the desktop launcher"
	@echo "  make cli-install     Install the selfdrop CLI into ~/.local/bin"
	@echo "  make desktop         Run Selfdrop in a native window"
	@echo "  make desktop-install Install the app menu entry and icon"
	@echo "  make desktop-uninstall Remove the app menu entry and icon"
	@echo "  make service-install Install a systemd user service for the server"
	@echo "  make service-uninstall Remove it"
	@echo "  make image           Build the jar, then the Docker image"
	@echo "  make image-full      Build the Docker image entirely inside Docker"
	@echo "  make android-image   Pull the Android SDK build image"
	@echo "  make android-build   Compile the Android debug APK in Docker"
	@echo "  make android-release Compile the Android release APK in Docker"
	@echo "  make android-test    Run Android unit tests in Docker"
	@echo "  make android-lint    Run Android lint in Docker"
	@echo "  make android-install Install the debug APK on a USB device (Linux)"
	@echo "  make android-shell   Open a shell in the Android build image"
	@echo "  make android-clean   Remove Android build output"
	@echo "  make clean           Remove Gradle build output"
	@echo "  make clean-data      Remove the local SQLite database and stored files"
	@echo "  make clean-tailwind  Remove the cached Tailwind CLI"
	@echo ""
	@echo "Variables: GRADLE, NPM, TAILWIND_VERSION, TAILWIND_INPUT,"
	@echo "           TAILWIND_OUTPUT, TAILWIND_CACHE, ANDROID_IMAGE, CLI_BIN"

## Install the Tailwind CLI into a cache directory outside the repository.
tailwind-deps:
	@if [ ! -x "$(TAILWIND_CACHE)/node_modules/.bin/tailwindcss" ]; then \
		echo "Installing Tailwind CLI $(TAILWIND_VERSION) into $(TAILWIND_CACHE)"; \
		$(NPM) install --prefix "$(TAILWIND_CACHE)" \
			--no-save --no-package-lock --silent \
			tailwindcss@$(TAILWIND_VERSION) @tailwindcss/cli@$(TAILWIND_VERSION); \
	fi

## Regenerate the committed Tailwind CSS file.
css: tailwind-deps
	NODE_PATH="$(TAILWIND_CACHE)/node_modules" \
		"$(TAILWIND_CACHE)/node_modules/.bin/tailwindcss" \
		-i $(TAILWIND_INPUT) \
		-o $(TAILWIND_OUTPUT) \
		--minify

## Regenerate CSS while editing templates or app.js.
css-watch: tailwind-deps
	NODE_PATH="$(TAILWIND_CACHE)/node_modules" \
		"$(TAILWIND_CACHE)/node_modules/.bin/tailwindcss" \
		-i $(TAILWIND_INPUT) \
		-o $(TAILWIND_OUTPUT) \
		--watch

## Compile, test, and assemble the application.
build:
	$(GRADLE) build

## Run the test suite.
test:
	$(GRADLE) test

## Alias for test.
check: test

## Start the application.
run:
	$(GRADLE) bootRun

## Run css-watch and the application together.
dev:
	$(MAKE) -j2 css-watch run

## Build the runnable jar used by the desktop launcher.
jar:
	$(GRADLE) bootJar

## Install the standalone Python CLI into ~/.local/bin (override with CLI_BIN).
cli-install:
	mkdir -p "$(CLI_BIN)"
	install -m 755 cli/selfdrop "$(CLI_BIN)/selfdrop"
	@echo "Installed $(CLI_BIN)/selfdrop"

## Run Selfdrop in a native WebKitGTK window.
desktop:
	./desktop/selfdrop

## Install the desktop entry and icon for the current user.
desktop-install:
	mkdir -p "$(DESKTOP_DIR)" "$(ICON_DIR)"
	sed -e 's|@REPO@|$(CURDIR)|g' \
		-e 's|@EXEC@|$(CURDIR)/desktop/selfdrop|g' \
		-e 's|@ICON@|io.selfdrop.Selfdrop|g' \
		desktop/selfdrop.desktop.in > "$(DESKTOP_FILE)"
	chmod +x desktop/selfdrop "$(DESKTOP_FILE)"
	cp src/main/resources/static/favicon.svg "$(DESKTOP_ICON)"
	@if command -v update-desktop-database >/dev/null 2>&1; then \
		update-desktop-database "$(DESKTOP_DIR)"; \
	fi
	@if [ -f "$(HOME)/.local/share/icons/hicolor/index.theme" ] && \
		command -v gtk-update-icon-cache >/dev/null 2>&1; then \
		gtk-update-icon-cache -q "$(HOME)/.local/share/icons/hicolor" || true; \
	fi
	@echo "Installed $(DESKTOP_FILE)"

## Remove the desktop entry and icon for the current user.
desktop-uninstall:
	rm -f "$(DESKTOP_FILE)" "$(DESKTOP_ICON)"
	@if command -v update-desktop-database >/dev/null 2>&1; then \
		update-desktop-database "$(DESKTOP_DIR)"; \
	fi
	@echo "Removed the Selfdrop desktop entry."

## Install a systemd user service that keeps the server warm at login.
service-install:
	@jar=$$(ls -t "$(CURDIR)"/build/libs/selfdrop-*.jar 2>/dev/null | grep -v -- '-plain' | head -n 1); \
	if [ -z "$(JAVA)" ]; then echo "java not found in PATH" >&2; exit 1; fi; \
	if [ -z "$$jar" ]; then echo "Build the jar first: make jar" >&2; exit 1; fi; \
	mkdir -p "$(SERVICE_DIR)" "$(CURDIR)/data/tmp"; \
	sed -e 's|@REPO@|$(CURDIR)|g' \
		-e "s|@JAR@|$$jar|g" \
		-e 's|@JAVA@|$(JAVA)|g' \
		desktop/selfdrop.service.in > "$(SERVICE_FILE)"; \
	systemctl --user daemon-reload; \
	echo "Installed $(SERVICE_FILE)"; \
	echo "Enable and start it with: systemctl --user enable --now selfdrop.service"

## Remove the systemd user service.
service-uninstall:
	-systemctl --user disable --now selfdrop.service >/dev/null 2>&1
	rm -f "$(SERVICE_FILE)"
	-systemctl --user daemon-reload
	@echo "Removed the Selfdrop user service."

## Build the jar on the host, then the Docker image that packages it.
image:
	$(GRADLE) bootJar
	docker compose build

## Build the image entirely inside Docker (needs network; CI/fresh machine).
image-full:
	docker build -f Dockerfile.build -t selfdrop:local .

## Pull the Android SDK image used for containerized builds.
android-image:
	docker pull $(ANDROID_IMAGE)

## Compile the Android debug APK inside the Docker build image.
android-build:
	$(ANDROID_RUN) ./gradlew --no-daemon :app:assembleDebug

## Compile the Android release APK inside the Docker build image.
android-release:
	$(ANDROID_RUN) ./gradlew --no-daemon :app:assembleRelease

## Run the Android unit tests inside the Docker build image.
android-test:
	$(ANDROID_RUN) ./gradlew --no-daemon :app:testDebugUnitTest

## Run Android lint inside the Docker build image.
android-lint:
	$(ANDROID_RUN) ./gradlew --no-daemon :app:lintDebug

## Install the debug APK on a USB-connected device (Linux, adb inside Docker).
android-install:
	android/install.sh

## Open an interactive shell in the Android build image.
android-shell:
	$(ANDROID_RUN) bash

## Remove Android build output.
android-clean:
	$(ANDROID_RUN) ./gradlew --no-daemon clean

## Remove Gradle build output.
clean:
	$(GRADLE) clean

## Remove the local SQLite database and stored files.
clean-data:
	rm -rf data

## Remove the cached Tailwind CLI.
clean-tailwind:
	rm -rf "$(TAILWIND_CACHE)"
