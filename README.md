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

## Reasoning questions

1. **Why separate `app.js` and `server.js`?** The app file defines how Express handles requests. The server file connects to MongoDB and starts listening. This makes it possible to import the configured app for a check without starting the production listener.
2. **Why register the error handler last?** Express moves forward through the middleware stack. When a router throws, Express skips ordinary middleware and looks farther down the stack for an error handler. A handler placed before the routers would already be behind the request, so later errors could reach Express's default handler and produce a different response.
3. **Why does refreshing a course route need `try_files`?** A browser refresh requests the deep URL from nginx, and a file-only server would look for a matching file or directory and return a 404. The last argument to `try_files` serves `index.html` when the path does not match a file or directory. React Router then reads the original URL and renders the course page.
4. **Why use `mongo:27017`?** Compose gives containers on its network a DNS name based on the service name, so `mongo` resolves to the database container. Inside the API container, `localhost` points to that same API container, where MongoDB is not running.
5. **Why leave the database port unpublished?** The API can reach MongoDB over the Compose network, so publishing its port would expose a database endpoint the browser never needs. On Linux, Docker's published-port rules can divert packets before they reach the chains used by tools such as UFW, so a host deny rule alone can give a misleading sense of isolation. [Docker packet filtering documentation](https://docs.docker.com/engine/network/packet-filtering-firewalls/#docker-and-ufw)
6. **When would Express or nginx serve the React build?** Express is convenient for a small app where a single process and deployment can handle both static files and API calls. nginx is a good fit when the frontend and API are separate services, because it can serve static files and route API requests while each service has its own runtime and build.
7. **What do `down` and `down -v` remove?** `docker compose down` removes the project's containers and network and keeps its named database volume. `docker compose down -v` would also remove the named MongoDB volume and erase the data stored in it.

## Self-study

- **MongoDB readiness.** Compose starts dependencies in order. With `condition: service_healthy`, it also waits for their health checks to pass. I used an authenticated MongoDB check against the Compose service name, so a temporary MongoDB instance listening only on loopback during initialization cannot pass it. nginx waits for the API to answer a database-backed request, and the API has a restart policy if its process exits. [Docker startup order](https://docs.docker.com/compose/how-tos/startup-order/)
- **Mongoose pagination.** `sort` puts the newest tasks first, with the ID breaking ties. `skip` moves past the previous pages and `limit` sets the page size. `countDocuments` uses the same filter to count all matches, which lets the UI show the total and determine whether another page exists. The limit of 50 caps the response size and the number of course references populated per request. [Mongoose queries](https://mongoosejs.com/docs/queries.html)
- **Compose environment handling.** Compose reads the root `.env` for substitutions such as `${WEB_PORT:-8080}` in the configuration. A service's `environment` explicitly passes values to its container, and `env_file` can load a list of container variables from a file. This project uses interpolation and `environment` so MongoDB, the API, and nginx each receive the settings they need. [Compose interpolation](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/), [container environment](https://docs.docker.com/compose/how-tos/environment-variables/set-environment-variables/)

## Challenges

The course-deletion check and the task-creation check both need to stay valid until their writes finish. With one API process, running those two operations in a shared queue prevents concurrent requests from creating an orphaned task. The seed goes through that same API, which keeps its writes subject to the same checks.

The nginx configuration has to preserve `/api` while also serving browser deep links. It matches API routes before applying the SPA fallback, and it resolves the API service name again after a container replacement. A gateway error uses the same JSON shape as the API so the client can display a message while Express is unavailable.
