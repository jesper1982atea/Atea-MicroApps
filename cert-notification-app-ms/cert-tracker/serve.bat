@echo off
cd dist
echo Startar server pa http://localhost:8080
echo Oppna http://localhost:8080 i din webblasare
echo Tryck Ctrl+C for att stanga av
python -m http.server 8080
