# Forum API

A Q&A forum API built with NestJS, following Clean Architecture and Domain-Driven Design.
Students ask and answer questions, comment, attach files, choose the best answer and get
notified.

Built while taking Rocketseat's Node.js course, to practice keeping business rules
independent from the framework.

## Architecture

```
src/
  core/      building blocks: entities, Either, WatchedList, domain events
  domain/    business rules, split into two contexts: forum and notification
  infra/     NestJS, Prisma, Redis, JWT, storage
```

- **Ports and adapters.** Use cases depend on abstract repositories, a hasher, an encrypter
  and an uploader. Prisma, bcrypt, JWT and Cloudflare R2 implement them in `infra/`, so unit
  tests run with in-memory versions and no database.
- **Errors as values.** Use cases return `Either<Error, Result>`, and controllers turn each
  error into an HTTP response.
- **Domain events between contexts.** Answering a question raises an event, and the
  notification context reacts to it. Forum code never calls notification code.
- **Watched lists.** Editing a question compares its attachments and writes only what was
  added or removed.
- **Cache in the repository.** Question details are cached in Redis for 15 minutes and
  dropped when the question changes. Use cases don't know the cache exists.

The domain is not fully framework-free: use cases use NestJS's `@Injectable()`, a trade-off
to avoid wiring each one by hand.

## Stack

TypeScript · NestJS 10 · Prisma · PostgreSQL · Redis · Zod · JWT (RS256) · Cloudflare R2 ·
Vitest

## Running locally

You need Node.js, pnpm, Docker and OpenSSL.

```bash
docker compose up -d
pnpm install
```

If pnpm reports ignored build scripts, run `pnpm approve-builds`.

Generate a key pair, outside of version control:

```bash
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out private.pem
openssl rsa -in private.pem -pubout -out public.pem
base64 -w0 private.pem   # JWT_PRIVATE_KEY
base64 -w0 public.pem    # JWT_PUBLIC_KEY
```

Create a `.env` file:

```bash
DATABASE_URL="postgresql://postgres:docker@localhost:5435/nest-clean?schema=public"
JWT_PRIVATE_KEY=""
JWT_PUBLIC_KEY=""

# Only used by file uploads. Any value works for the other routes.
CLOUDFLARE_ACCOUNT_ID="local"
AWS_BUCKET_NAME="local"
AWS_ACCESS_KEY_ID="local"
AWS_SECRET_ACCESS_KEY="local"
```

Then create the tables and start the API on port 3333:

```bash
pnpm prisma migrate deploy
pnpm prisma generate
pnpm start:dev
```

`client.http` has sample requests for the VS Code REST Client. `POST /questions` also needs
an `attachments` array, which can be empty.

## Endpoints

Every route needs a Bearer token, except creating an account and logging in.

| Method | Route | |
| --- | --- | --- |
| POST | `/accounts` | Create an account |
| POST | `/sessions` | Log in |
| GET, POST | `/questions` | List recent questions, ask one |
| GET | `/questions/:slug` | Question details |
| PUT, DELETE | `/questions/:id` | Edit or delete a question |
| GET | `/questions/:questionId/answers` | List answers |
| POST | `/questions/:questionId/answer` | Answer a question |
| GET, POST | `/questions/:questionId/comments` | List or add comments |
| DELETE | `/questions/comments/:id` | Delete a comment |
| PUT, DELETE | `/answers/:id` | Edit or delete an answer |
| PATCH | `/answers/:answerId/choose-as-best` | Choose the best answer |
| GET, POST | `/answers/:answerId/comments` | List or add comments |
| DELETE | `/answers/comments/:id` | Delete a comment |
| POST | `/attachments` | Upload a PNG, JPG or PDF up to 2 MB |
| PATCH | `/notifications/:notificationId/read` | Mark a notification as read |

## Tests

```bash
pnpm test        # unit tests, no database needed
pnpm test:e2e    # needs PostgreSQL and Redis running
```

All 51 unit tests pass. The e2e suite is being fixed: 14 of 25 tests pass. Test files
currently share one database schema, some fixtures are incomplete, and the upload test needs
real R2 credentials.
