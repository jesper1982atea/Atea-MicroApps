#!/bin/bash
cd dist
echo "Startar server på http://localhost:8080"
echo "Öppna http://localhost:8080 i din webbläsare"
echo "Tryck Ctrl+C för att stänga av"
python3 -m http.server 8080
