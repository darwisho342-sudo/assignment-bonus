# Study Tracker

Study Tracker groups study tasks by course. Use the task list to filter by course or status, or open a course to manage its details and tasks.

## Run with Docker Compose

Install Docker with the Compose plugin, then run these commands in a terminal.

```sh
git clone https://github.com/darwisho342-sudo/assignment-bonus.git study-tracker
cd study-tracker
cp .env.example .env
```

In PowerShell, the copy command is `Copy-Item .env.example .env`. Fill in these settings in the root `.env` file.

| Variable | Value |
| --- | --- |
| `MONGO_INITDB_ROOT_USERNAME` | Replace the example with a username such as `study_admin`. |
| `MONGO_INITDB_ROOT_PASSWORD` | Replace the example with a long random password. Use a URI-safe value such as 48 random hexadecimal characters, since Compose inserts it into the MongoDB URI as written. |
| `MONGODB_DATABASE` | Database name, defaults to `study_tracker`. |
| `WEB_PORT` | Host port for nginx, defaults to `8080` and binds to loopback. |
| `PORT` | Internal API port, defaults to `3000`. |
| `NODE_ENV` | API environment, defaults to `production`. |

```sh
docker compose up -d --build
docker compose ps
docker compose exec api node seed.js
```

Open <http://localhost:8080>, or substitute your chosen `WEB_PORT`. Run the seed command once the API is healthy. The seed uses the course codes and existing task titles to skip records on subsequent runs through the API. MongoDB creates the root account when it first initializes an empty volume. Changing the root `.env` credentials later also requires updating the account in MongoDB.

## Run without Docker

Install Node.js 26 LTS and start a local MongoDB instance on port `27017`. In the first terminal:

```sh
cd server
cp .env.example .env
npm ci
npm run dev
```

Set `MONGODB_URI` in `server/.env` to match your local instance, including credentials and an authentication database if your instance requires them. Node's built-in `--env-file` option loads this file for development and keeps dependency setup simple. The regular start command gets its environment from Compose in the container.

In a second terminal, from the repository root:

```sh
cd client
npm ci
npm run dev
```

Open <http://localhost:5173>. Vite proxies `/api` to `http://127.0.0.1:3000` and serves the React entry page for deep links. If you change the API port for development, copy `client/.env.example` to `client/.env` and update `API_PROXY_TARGET` to match. To seed the local database, run `npm run seed` in `server/` while the API is running.

## File organization

| File or directory | Responsibility |
| --- | --- |
| `server/app.js` | Builds the Express app, mounts the routers, and registers the final middleware. |
| `server/server.js` | Connects to MongoDB, waits for model indexes, then opens the HTTP listener on all container interfaces. |
| `server/config.js` | Reads the API environment once and validates, converts, and freezes the configuration. |
| `server/models/` | Defines both Mongoose schemas and the shared JSON transform. |
| `server/routes/courses.js` | Handles course CRUD and prevents deletion while tasks reference the course. |
| `server/routes/tasks.js` | Handles task CRUD, course lookup, filters, and pagination. |
| `server/routes/validate.js` | Checks IDs and reads editable fields from the request bodies. |
| `server/routes/courseWrites.js` | Serializes course deletion and task creation in the single API process. |
| `server/middleware/HttpError.js` | Stores the status, message, and details for an expected request failure. |
| `server/middleware/notFound.js` | Sends unmatched requests to the error handler as a 404. |
| `server/middleware/errorHandler.js` | Maps errors to HTTP statuses and returns the shared JSON envelope. It logs unexpected failures on the server. |
| `server/seed.js` | Uses the running API to add sample courses and tasks. |
| `client/src/api/` | Wraps fetch for both resources and passes server error messages to the UI. |
| `client/src/pages/`, `client/src/components/` | Renders the two routes and their forms, list, filters, and pagination. |
| `client/nginx.conf`, `compose.yaml` | Serve the React build, forward API paths, and wire the three services together. |

## Testing evidence

The [Compose verification workflow](.github/workflows/compose-verification.yml) builds the images and captures a terminal transcript. Its [verification commands](verification/compose.sh) cover port publishing, API failures, filtering, pagination, persistence, browser refresh, an API outage, and database authentication.
