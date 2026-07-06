import js from '@eslint/js';
import globals from 'globals';
import jsdoc from 'eslint-plugin-jsdoc';

export default [
    {
        ignores: [
            'node_modules/',
            'coverage/',
            'dist/',
            'build/',
            '.env',
            '.env.test',
            '.env.example',
            '.env.test.example',
            '*.log',
            '.DS_Store',
            '.vscode/',
            '.idea/',
            'eslint-report.html'
        ]
    },

    js.configs.recommended,

    {
        files: ['**/*.js'],

        plugins: {
            jsdoc
        },

        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',

            globals: {
                ...globals.node,
                ...globals.jest
            }
        },

        settings: {
            jsdoc: {
                tagNamePreference: {
                    returns: 'returns',
                    throws: 'throws'
                },
                mode: 'typescript'
            }
        },

        rules: {
            'indent': ['error', 4],
            'linebreak-style': ['error', 'unix'],
            'quotes': ['error', 'single', { avoidEscape: true }],
            'semi': ['error', 'always'],
            'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
            'no-console': ['warn', { allow: ['warn', 'error', 'info'] }],
            'eqeqeq': ['error', 'always'],
            'no-var': 'error',
            'prefer-const': 'error',
            'prefer-arrow-callback': 'error',
            'no-implicit-coercion': 'error',
            'object-shorthand': 'error',
            'comma-dangle': ['error', 'never'],
            'curly': ['error', 'all'],
            'brace-style': ['error', '1tbs'],
            'key-spacing': ['error', { beforeColon: false, afterColon: true }],
            'no-multiple-empty-lines': ['error', { max: 2, maxEOF: 1 }],
            'space-before-function-paren': ['error', {
                anonymous: 'always',
                named: 'never',
                asyncArrow: 'always'
            }],
            'arrow-spacing': 'error',
            'space-before-blocks': 'error',
            'object-curly-spacing': ['error', 'always'],
            'array-bracket-spacing': ['error', 'never'],
            'computed-property-spacing': ['error', 'never'],
            'no-trailing-spaces': 'error',
            'no-multi-spaces': 'error',
            'max-len': ['warn', { code: 120 }],

            // JSDoc — required on every exported function, checked against the
            // @author/@createdBy/@updatedBy/@param/@returns convention already used
            // in controllers/services (see auth.controller.js, auth.service.js)
            'jsdoc/require-jsdoc': ['warn', {
                publicOnly: true,
                require: {
                    FunctionDeclaration: true,
                    MethodDefinition: true,
                    ClassDeclaration: true
                }
            }],
            'jsdoc/require-description': 'warn',
            'jsdoc/require-param': 'warn',
            'jsdoc/require-param-description': 'off',
            'jsdoc/require-param-name': 'error',
            'jsdoc/require-param-type': 'warn',
            'jsdoc/require-returns': 'warn',
            'jsdoc/require-returns-check': 'warn',
            'jsdoc/require-returns-description': 'off',
            'jsdoc/check-param-names': 'error',
            'jsdoc/check-tag-names': ['error', { definedTags: ['author', 'createdBy', 'updatedBy', 'swagger'] }],
            'jsdoc/check-types': 'error',
            'jsdoc/check-alignment': 'error',
            'jsdoc/no-undefined-types': ['warn', { definedTypes: ['Express'] }],
            'jsdoc/valid-types': 'error',
            'jsdoc/multiline-blocks': 'error',
            'jsdoc/tag-lines': ['warn', 'never', { startLines: 1 }]
        }
    }
];