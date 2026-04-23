# Add-In Translation Sample

![platforms](https://img.shields.io/badge/platform-windows%20%7C%20osx%20%7C%20linux-lightgray.svg)
[![node.js](https://img.shields.io/badge/Node.js-20.13-blue.svg)](https://nodejs.org)
[![npm](https://img.shields.io/badge/npm-10.5-blue.svg)](https://www.npmjs.com/)
[![license](https://img.shields.io/:license-mit-green.svg)](https://opensource.org/licenses/MIT)

---

This sample uses the Machine Translation API to generate different language version of a Fusion add-in.

![Thumbnail](thumbnail.png)

It uses a modified version of the [Parameter I/O](https://github.com/AutodeskFusion360/ParameterIO_Python) Fusion sample add-in that has a `strings.py` file that lists all the strings that the add-in uses.
This makes the translation of the add-in to other languages much easier, since only that file needs to be updated. 

When the user selects a language, the app generates a new `strings-{language code}.py` file and uses it inside the zip file that was created from the `ParameterIO.bundle` folder that contains all the other files of the add-in.

The UI of the sample lists all the supported languages provided by the https://developer.api.autodesk.com/languagetranslation/v1/languages endpoint.

Then the `strings.py` file's content is translated using the https://developer.api.autodesk.com/languagetranslation/v1/translate endpoint.

---

## Run locally

1. Install dependencies:
   `npm install`
2. Create a `.env` file in the repo root with this content:
```
APS_CLIENT_ID=your_client_id
APS_CLIENT_SECRET=your_client_secret
```
3. Start the web app:
   `npm start`

App will run at `http://localhost:3000/`.

---

## License

All samples must use the **MIT license**.

Include a `LICENSE` file in the repository as well.
