# Learning journal

## Milestone one · Follow a health check

Start at the dashboard and follow a single click through all three processes. This exercise teaches the runtime boundaries you will use again for indexing and retrieval.

### 1. Read the dashboard as a contract

Open [the dashboard page](frontend/src/app/dashboard/page.tsx) and [HealthPanel.tsx](frontend/src/components/HealthPanel.tsx). The page renders a real empty collection. HealthPanel is a client component because it handles a button click, request state and browser-local time formatting.

On mount or **Refresh**, the panel calls `/api/health`. It reads the JSON even for HTTP 503 because the response carries useful partial availability. It distinguishes a failed request from a known unhealthy dependency. An abort controller cancels a previous request when a new refresh starts or the component unmounts. A stale request cannot overwrite the current loading state.

Try explaining the difference between “Unavailable” and “Unknown.” The first comes from a completed health check. The second means the browser could not read a valid health response.

### 2. Follow the request across the server boundary

Read [the Next.js route handler](frontend/src/app/api/health/route.ts). `GET` runs on the Next.js server. It checks two fixed Spring endpoints concurrently with `Promise.all`. Each fetch has a four-second upper bound, refuses redirects, disables caching and accepts only a successful response containing `status === "UP"`. A network exception becomes a false probe result.

| Condition | live | ready | Web route HTTP status |
| --- | --- | --- | --- |
| Spring and PostgreSQL available | true | true | 200 |
| Spring serving requests, database unreachable | true | false | 503 |
| Spring unreachable | false | false | 503 |

The web handler returns a small application-owned contract. The browser can inspect readiness without receiving database addresses, login errors or credentials. A later page can use the same contract without importing Spring-specific types. [Next.js route handlers](https://nextjs.org/docs/app/getting-started/route-handlers)

### 3. Find the backend behavior in configuration

Read [DevBrainApplication.java](backend/src/main/java/dev/devbrain/DevBrainApplication.java), then [application.properties](backend/src/main/resources/application.properties). The Java class starts Spring and discovers the configured components. JDBC and Actuator dependencies in [pom.xml](backend/pom.xml) supply the datasource and health indicators. Three settings express most of the probe behavior:

```properties
management.endpoint.health.group.liveness.include=livenessState
management.endpoint.health.group.readiness.include=readinessState,db
management.endpoint.health.show-details=never
```

Liveness asks whether the application is alive. Readiness asks whether it can serve work that requires its dependencies. If the database stops, repeatedly restarting a healthy Java process would waste resources. The pool allows at most three connections, and a caller waits at most 2.5 seconds to acquire one. The four-second web timeout leaves time for that check and its response. [Spring Boot Actuator endpoints](https://docs.spring.io/spring-boot/reference/actuator/endpoints.html)

### 4. Separate the cluster, database and login

Read [bootstrap.sql](scripts/database/bootstrap.sql) and [the launcher](scripts/Start-DevBrainAI.ps1). A cluster is one PostgreSQL server's data directory. It can contain multiple databases. A login role authenticates a connection, and SQL grants determine what it can do afterward.

The launcher hashes the checkout path to pick a local state directory. A named mutex prevents two launchers for the same checkout from racing. It checks ports, protects the state directory, initializes the cluster with SCRAM authentication and provisions `devbrain_app`. SQL checks the catalog before creating the role or database, so another launch can use the same state. The runtime login can connect without a superuser privilege. Later migrations will introduce narrow schema privileges for domain data.

Inspect how the bootstrap script uses `format('%L', ...)` inside the role creation statement. In the actual file, `%L` sits in a full SQL statement and quotes the password as a literal. The password comes from a short-lived environment variable and is absent from the command line. A temporary ACL-protected file supplies the initial administrator password to PostgreSQL 18's initdb. [PostgreSQL 18 initdb](https://www.postgresql.org/docs/18/app-initdb.html)

### 5. Understand the visual system

Read [globals.css](frontend/src/app/globals.css), [StackFigure.tsx](frontend/src/components/StackFigure.tsx) and [ThemeToggle.tsx](frontend/src/components/ThemeToggle.tsx). CSS custom properties name the roles of colors such as ink, panel, edge and accent. Reassigning tokens switches the entire theme. System preference supplies a default, while the explicit user choice persists locally. Keyboard focus, text status labels and reduced-motion handling are part of the base styles.

The topology is an authored diagram of the workbench itself. Its three layer definitions drive both the drawing and the selector buttons. Clicking a layer changes the highlighted outline, pressed state and caption together. Repository graphs will draw from indexed dependency records later.

### 6. Read the evidence

[HealthContractTest.java](backend/src/test/java/dev/devbrain/HealthContractTest.java) starts Spring on a random port with an unavailable JDBC destination. It uses real HTTP requests to assert exact response status, sanitized body and absence of the environment endpoint. A mock controller would miss a configuration error such as including the database in liveness.

[workbench.spec.ts](frontend/tests/workbench.spec.ts) covers navigation, diagram selection, theme persistence, dashboard recovery and an optional real-stack check. A controlled 503 makes the failure scenario repeatable. The live test checks that the actual runtime configuration and PostgreSQL work together. The two test modes answer different engineering questions.

## Exercises

1. Before opening the code, draw the path of a Refresh request. Mark where the database password is needed and where it would be a leak. Check your drawing against ARCHITECTURE.md.
2. Sketch the dashboard for each row of the health table. Then run the automated outage test and compare its two response assertions with your prediction.
3. In a local learning branch, rewrite the Storage caption. Run the browser tests and explain which assertion constrains the public behavior. Restore the original caption when the exercise is complete.
4. Extend the browser fixture so the first request fails before any JSON arrives. Predict the labels and recovery path, then test your hypothesis.
5. Inspect the SQL grants. Write down which permission a future read-only repository listing would need once a table exists, and which process should own schema migration.

**Checkpoint.** Explain why this milestone has no domain entity, why the database probe still matters, and how you would prevent workspace A from reading workspace B when the first source file arrives.
