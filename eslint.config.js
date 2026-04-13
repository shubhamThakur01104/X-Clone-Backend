import js from "@eslint/js";

export default [
    js.configs.recommended, // Yeh default recommended rules apply karega
    {
        // Yeh tumhari purani .eslintignore file ka kaam karega
        ignores: [
            "node_modules/**",
            "dist/**",
            "build/**",
            "logs/**",
            "*.config.js",
            "k6"
        ],
    },
    {
        languageOptions: {
            ecmaVersion: "latest",
            sourceType: "module",
            globals: {
                // Backend ke liye Node.js globals enable karna zaroori hai
                process: "readonly",
                __dirname: "readonly",
                module: "readonly",
                require: "readonly",
                console: "readonly"
            }
        },
        rules: {
            // Yahan tum apne custom rules daal sakte ho
            "no-unused-vars": "warn",
            "no-undef": "error",
            "no-console": "off" // Backend mein logs chahiye hote hain isliye off
        }
    }
];