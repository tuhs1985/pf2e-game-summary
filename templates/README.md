# Curated Game Summary templates

This folder on the `main` branch supplies **Files → Browse curated templates**. The initial selections are [GGS](GGS.template.json) and [Covalon](Covalon.template.json). The [example files](../docs/examples/) are a separate collection.

## Add or update a template

1. In Game Summary, save the design and choose **Files → Share template**. Review the defaults, descriptions, links and rules for anything private. Never use **Export session** here.
2. Save the file directly in this folder with a clear name such as `My-Game.template.json`. The filename supplies the list label. The preview uses the template’s internal name and revision. Keep each file at or below 8 MiB.
3. Run `node --test tests/catalog.test.mjs` and preview the file through local import. Review the public content before publishing the folder change to `main`.
4. Once published, choose **Refresh** in the catalog. GitHub may briefly cache changes. The app reads this folder on demand, so changing the selection does not require rebuilding the website.

Replace a file under the same name to update the selection, or remove it from this folder to stop listing it. Copies already imported by players stay on their devices. Keep the release notes and website version policy in [the workflow](../docs/WORKFLOW.md) in mind for content updates.
