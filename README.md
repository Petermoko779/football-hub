# Football Hub

A lightweight dashboard for Premier League and UEFA club football fixtures, results, standings, live scores, and match details.

## Run locally

1. Install Node.js 20 or newer.
2. Double-click `start.bat`.
3. The dashboard opens at <http://127.0.0.1:8765/>.

The local Node.js service retrieves football data from ESPN and serves the dashboard. No npm packages are required. The app provides match information and official match-centre links where available; it does not stream video.

## Competitions

- Premier League
- UEFA Champions League
- UEFA Europa League
- UEFA Conference League

## Deploy on Render

The repository includes a Render Blueprint (`render.yaml`). In Render, choose **New > Blueprint**, connect this GitHub repository, and deploy the `football-hub` service using the **Free** plan. Render provides a public `onrender.com` URL after deployment.

Free Render services can spin down when idle, so the first request after a quiet period may take about a minute to respond.

