# REMETRA

E-Waste Metal Recovery & Advanced Resource Treatment System

Recycle • Recover • Rebuild

REMETRA is a proposed e-waste resource-recovery system integrating selected-metal recovery, process-liquid treatment, and process monitoring.

## Project overview

- Selected-metal recovery
- Process-liquid treatment and filtration
- Proposed ESP32-based sensor monitoring
- pH, conductivity, temperature, and flow monitoring
- Dashboard, simulated alerts, and batch records

The web dashboard in this repository is a software demonstration prototype. Its sensor values are simulated; no ESP32 or laboratory equipment is connected. Treatment performance, discharge suitability, recovery efficiency, and purity require experimental validation.

## Team

- Team NEXT GEN HACKER
- Team Leader: Saranya T
- Department of IoT, Mangayarkarasi College of Engineering

## Local development

```powershell
npm install
npm run dev
```

Build and preview:

```powershell
npm run build
npm run preview
```

## Deploy to GitHub Pages

The GitHub Actions workflow in `.github/workflows/deploy.yml` builds and deploys the app when changes are pushed to `main`. In the repository, open **Settings → Pages** and set the source to **GitHub Actions**.

The Vite base path is configured for the `Remetraai` repository name. If the repository is renamed, update `base` in `vite.config.js` to match.
