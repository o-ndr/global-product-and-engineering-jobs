# Global Product and Engineering Jobs

[Global Product and Engineering Jobs](https://o-ndr.github.io/global-product-and-engineering-jobs/) is a small job board for experienced professionals in global product management, internationalization engineering and multilingual AI.

I am [Oleksandr Pysaryuk](https://languagesandstories.com/about.html). I built the board with Claude Code.

## The daily update

1. GitHub starts [the update](.github/workflows/update.yml) once a day.
2. [collect.mjs](collect.mjs) reads the public job lists of the companies in [companies.json](companies.json).
3. [rules.mjs](rules.mjs) selects the jobs, first by title and then by description.
4. [page.mjs](page.mjs) writes the web page, and GitHub publishes it.

When a company takes an ad down, the next update removes it from the board.

## Jobs that the script cannot read

The script reads four systems that companies use to publish jobs: Greenhouse, Ashby, Lever and SmartRecruiters. In SmartRecruiters it reads only the job titles. I add jobs from other systems to [manual.json](manual.json) by hand, and each one is removed 30 days after I last checked it.

[hidden.json](hidden.json) lists the jobs that I removed by hand, with the reason.

## Suggest a company or a job

[Open an issue](https://github.com/o-ndr/global-product-and-engineering-jobs/issues) with a link to the company's job page.

## Run it on your computer

You need [Node.js](https://nodejs.org/) 22 or newer. The project uses no other packages.

```
node collect.mjs
node page.mjs
```

Then open `public/index.html`. To look for more companies, add their names to [candidates.txt](candidates.txt) and run `node find-companies.mjs`. It writes the companies it finds to `companies.found.json`.

## License

The code is available under the [MIT license](LICENSE). The job ads are the property of the companies that published them.
