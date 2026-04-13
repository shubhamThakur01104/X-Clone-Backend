import * as Sentry from "@sentry/node"

Sentry.init({
    dsn: "https://1399404befb8b17a16394caecf5a59f7@o4511212814401536.ingest.de.sentry.io/4511212819710032",
    // Setting this option to true will send default PII data to Sentry.
    // For example, automatic IP address collection on events
    sendDefaultPii: true,
});