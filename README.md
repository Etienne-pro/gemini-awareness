# Gemini Enterprise Awareness Workshop

This repository contains a static web application for a 2-hour hybrid workshop on Gemini Enterprise. The application runs in the browser with no backend and no build step.

## Features

- Light and dark color themes saved in browser `localStorage`.
- Progress tracking across the 8 workshop sections, saved in `localStorage`.
- One-click copy for prompts and download buttons for sandbox datasets.
- Interactive 6-scenario Traffic-Light Data Triage quiz (Module 3) and 4-part Prompt Builder (Module 5).

## Project Structure

- [index.html](./index.html): Main application layout.
- [styles.css](./styles.css): Light and dark theme styles.
- [app.js](./app.js): Navigation, view mode logic, interactive widgets, and facilitator timer engine.
- [data.js](./data.js): Structured workshop content, checklists, quiz scenarios, and sandbox files.
