# Code signing policy

IT Island (TinHocLab) publishes Windows installers built from this public repository `xonpro147z/IT-Lab`.

Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org).
*(Applies once the project is accepted into the SignPath Foundation open-source program; until then Windows builds are unsigned.)*

## What gets signed
- `IT-Island-<version>-Setup.exe`, `IT-Island-<version>-Portable.exe`
- `IT-Island-GiaoVien-<version>-Setup.exe`, `IT-Island-GiaoVien-<version>-Portable.exe` (teacher edition)
- The `IT Island.exe` application inside those installers

Only artifacts built by GitHub Actions (`.github/workflows/build.yml`) from a version tag `v*` on this repository are submitted for signing. Nothing built on a personal computer is signed.
Third-party binaries shipped unchanged (Electron runtime libraries, bundled tools under `src/vendor/`) are not signed with the project certificate.

## Team roles
| Role | Member | Responsibilities |
|---|---|---|
| Author / Committer | [@xonpro147z](https://github.com/xonpro147z) | Writes and reviews all code merged into `main` |
| Reviewer | [@xonpro147z](https://github.com/xonpro147z) | Reviews every change before a release tag |
| Approver | [@xonpro147z](https://github.com/xonpro147z) | Manually approves every signing request in SignPath |

All members use multi-factor authentication on GitHub and SignPath.

## Privacy policy
This program will not transfer any information to other networked systems unless specifically requested by the user or the person installing or operating it. Specifically:
- **Update check**: reads public release information from `api.github.com` / `github.com` and lesson content from `raw.githubusercontent.com` (no personal data sent).
- **Classroom (LAN)**: student results are sent only to the teacher computer on the same local network, which the teacher starts.
- **Internet sync (optional)**: only when a teacher configures their own Firebase project, accounts, scores and progress are stored in that teacher's Firebase database (Google). Nothing is sent to the authors of this program.
- **Optional services configured by the teacher with their own keys**: Google Gemini (AI question writing), GIPHY (GIF search).
