# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| 1.0.x (latest) | Yes |
| Earlier versions | No |

## Reporting a vulnerability

Please **do not** open a public issue for security problems. Report them privately using GitHub's [private vulnerability reporting](https://github.com/abismalmx/FronTyp/security/advisories/new) on this repository (**Security → Report a vulnerability**). Include:

- The affected version and Obsidian platform (desktop, Android, iOS).
- A description of the issue and its impact.
- Steps to reproduce or a proof of concept, if available.
- Any suggested mitigation.

You can expect an initial acknowledgement within a few days. Please allow time for a fix and release before public disclosure.

## Scope

In scope: vulnerabilities in the plugin code (`src/`), its build/release artifacts, and dependency vulnerabilities that affect the shipped plugin. Out of scope: vulnerabilities in Obsidian itself, third-party themes or snippets, and Google Fonts or Fontsource catalog data (report those upstream).

## Automated security checks

This repository runs CodeQL static analysis, OSV-Scanner dependency audits, secret scanning with push protection, Dependabot alerts, and Renovate dependency updates.

---

# Política de seguridad

## Versiones compatibles

Solo la última versión de la rama `1.0.x` recibe parches de seguridad.

## Cómo reportar una vulnerabilidad

No abras un issue público para problemas de seguridad. Usa el [reporte privado de vulnerabilidades de GitHub](https://github.com/abismalmx/FronTyp/security/advisories/new) (**Security → Report a vulnerability**) e incluye la versión afectada, la plataforma de Obsidian, la descripción del impacto y pasos de reproducción si existen. Recibirás un acuse de recibo inicial en unos días; espera al parche y a la publicación de la versión antes de divulgar el problema.
