# Changelog

The notable changes to this project. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

No release has been tagged yet, so the entries are grouped by the date of the commits. The version in `pyproject.toml` has been 1.0.0 since the first commit.

## [Unreleased]

### Added

- Tests for the rate when some calls fail, the spacing of requests after a pause, the levels of `--fail-on`, the file name of a saved report, scans that ended early, a list of tools that is not a list, and the order of findings with the same severity.
- `CHANGELOG.md`, `CONTRIBUTING.md` and `SECURITY.md`.

### Fixed

- The report of a scan made on this computer left the line "Model behind the bot" empty. It now says "Not recorded".

## 2026-12-31

### Changed

- The project has its own look and new pictures.

## 2026-12-30

### Added

- A research paper about the project, linked from the documentation.

### Changed

- The site was rebuilt as a security report with its documentation inside.
- The site is uploaded and published in separate jobs.
- The generated documentation pages are left out of the search for repeated code.

## 2026-12-29

### Added

- The scanner, the sample bots and the measurement.
- The report page, and the full measurement.
- A count of the leaks that the detector missed in real replies.
- The measured results, the README and the documentation.
- A link to the project's own address.

### Changed

- The probes ask for an easier mark, so small models are tested on obeying and not on spelling.
- A scan that was cut short says so, and addresses are read with one parser.
- Every package is pinned by hash, and target files are opened by name only.
- The page for scans made on this computer was tidied.
- The model server uses a fixed port.
- The measurements were saved twice, after the first full run and after the count of missed leaks was added.
