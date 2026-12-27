module.exports = {
  ci: {
    collect: {
      startServerCommand:
        "npm run preview -- --host localhost",

      startServerReadyPattern:
        "Local:",

      startServerReadyTimeout:
        30000,

      url: [
        "http://localhost:4173/",
        "http://localhost:4173/login",
        "http://localhost:4173/signup",
      ],

      numberOfRuns: 3,

      settings: {
        formFactor: "mobile",
        throttlingMethod: "simulate",

        screenEmulation: {
          mobile: true,
          width: 390,
          height: 844,
          deviceScaleFactor: 2,
          disabled: false,
        },
      },
    },

    assert: {
      assertions: {
        "categories:performance": [
          "error",
          { minScore: 0.90 },
        ],

        "categories:accessibility": [
          "error",
          { minScore: 0.95 },
        ],

        "categories:best-practices": [
          "error",
          { minScore: 0.95 },
        ],

        "categories:seo": [
          "warn",
          { minScore: 0.90 },
        ],

        "largest-contentful-paint": [
          "error",
          { maxNumericValue: 2500 },
        ],

        "cumulative-layout-shift": [
          "error",
          { maxNumericValue: 0.1 },
        ],

        "total-blocking-time": [
          "warn",
          { maxNumericValue: 200 },
        ],
      },
    },

    upload: {
      target: "filesystem",
      outputDir: "../reports/lighthouse",
    },
  },
};