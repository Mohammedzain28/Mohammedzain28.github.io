# Cannon Shooter

Cannon Shooter is an arcade game made for an Advanced Programming course. It was written in Python with Pygame, and this site adds a JavaScript version that runs in the browser.

**Live site:** https://mohammedzain28.github.io

## Pages

| Page | What's on it |
|------|--------------|
| `index.html` | Home page, with a live demo where an AI plays the game |
| `play.html` | The playable game, live stats and a leaderboard |
| `about.html` | How the code works: the classes, the game loop and collisions |
| `production-line.html` | Final project: a simulated wooden chair production line |
| `downloads/cannon_shooter.py` | The original Pygame source |

## Project structure

```
assets/js/game/cannon-shooter.js   Game engine: Cannon, Ball, Target, FloatingText, Game
assets/js/game/play.js             Play page: stats, touch controls, leaderboard
assets/js/game/demo.js             Home page AI demo
assets/css/game.css                Styles added on top of the template
images/chair_production_line.gif   Chair production-line animation
images/grafana/                    E10 Grafana dashboard screenshots
```

The leaderboard is saved in the browser's `localStorage`. GitHub Pages only serves static files and can't run a server, so each player's scores stay on their own device.

## Run the Python version

```
pip install pygame
python downloads/cannon_shooter.py
```

## Credits

The site design is [Solid State](https://html5up.net/solid-state) by HTML5 UP, used under the CCA 3.0 license (see `LICENSE.txt`).
