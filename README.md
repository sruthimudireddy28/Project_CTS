# Task Tracker App

This is a small full-stack sample project built with:

- ASP.NET Core (`.NET 10`, C#) for the backend API
- Angular 20 for the frontend

## Project structure

- `TaskTracker.Api` - minimal API with in-memory task storage
- `task-tracker-client` - Angular standalone app
- `TaskTrackerApp.sln` - solution file for the backend

## Features

- View seeded tasks from the API
- Add a new task
- Toggle a task between pending and complete
- Delete a task
- Angular dev proxy wired to the API at `/api/tasks`

## Run the backend

```bash
cd /Users/ishaqshaik/Documents/New\ project/task-tracker-app/TaskTracker.Api
dotnet run
```

The API is configured for:

- `http://localhost:5056`
- `https://localhost:7056`

## Run the frontend

```bash
cd /Users/ishaqshaik/Documents/New\ project/task-tracker-app/task-tracker-client
npm install
npm start
```

The Angular app runs on `http://localhost:4200` and proxies `/api` requests to the backend.

## Notes

- The backend uses in-memory data, so tasks reset when the API restarts.
- In this environment, package installation may require network access. If `npm install` or `dotnet restore` is blocked, rerun them where network access is available.
