import attributesImage from "../assets/en/attributes.png";
import editImage from "../assets/en/edit.png";
import inventoryImage from "../assets/en/inventory.png";
import playImage from "../assets/en/play.png";
import promptsImage from "../assets/en/prompts.png";
import rawJsonImage from "../assets/en/raw-json.png";
import storyImage from "../assets/en/story.png";
import welcomeImage from "../assets/en/welcome.png";
import { assertHelpCatalog, type HelpCatalog } from "../model";

export const helpEn: HelpCatalog = assertHelpCatalog({
  heroTitle: "How to use :JUGALE",
  topics: [
    {
      id: "start",
      title: "Start with JUGALE",
      summary: "Create, edit and validate your characters with your favourite chatbot, then open and play them with JUGALE.",
      sections: [
        {
          title: "What you need",
          intro: "To create your character in JUGALE, prepare a folder and open it from the home screen with Open folder. The folder always stays yours and contains:",
          files: [
            { name: "character.json", description: "Your character sheet. You can create it with your favourite chatbot using the prompts in {book}." },
            { name: "images/", description: "The images you want to see on the sheet, displayed in alphabetical order." },
            { name: "history/", description: "Chronological versions of your character. It is optional: JUGALE creates it automatically when you save your first version." },
          ],
          note: "You can also open character.json on its own: the sheet still works, but without images or version history.",
          links: [
            { topicId: "files", label: "See how a character folder works" },
            { topicId: "json", label: "See what character.json contains" },
          ],
        },
        {
          title: "Create your first character",
          intro: "character.json is readable text that you can edit yourself or create with a GPT. JUGALE prepares the prompt and the exact file format for you.",
          links: [
            { topicId: "chatbots", label: "Create one with a GPT" },
            { topicId: "json", label: "Understand the JSON file" },
          ],
        },
        {
          title: "Open it and play",
          intro: "Choose Open folder and select the folder that contains character.json. Use Open JSON only when you have the file without its folder.",
          media: {
            src: welcomeImage,
            alt: "JUGALE welcome screen with Open folder and Open JSON buttons",
            caption: "Open folder keeps the character, images and versions together.",
          },
          steps: [
            "Stay in Play to manage HP, resources, rests, attacks and spells.",
            "Use the tabs at the top to see attributes, inventory and story.",
            "Tap {pencil} when you want to change the character sheet itself.",
          ],
          links: [
            { topicId: "play", label: "See how the sheet works" },
            { topicId: "manage", label: "Edit and save" },
          ],
        },
        {
          title: "Just looking around?",
          intro: "Open Try an example on the welcome screen. You can explore every section without touching your files.",
        },
      ],
    },
    {
      id: "play",
      title: "Use the character sheet",
      summary: "Find HP, rolls, abilities, equipment and story at a glance.",
      sections: [
        {
          title: "The four sections",
          intro: "Everything you need is grouped into four tabs. Empty Inventory or Story tabs may appear after you add content in Edit mode.",
          gallery: [
            {
              title: "Play",
              body: "Use Damage and Heal for HP. The same page holds temporary HP, rests, conditions, resources, attacks and spells.",
              media: { src: playImage, alt: "Play tab showing HP and session actions", caption: "Play is the page to keep open at the table." },
            },
            {
              title: "Attributes",
              body: "Check ability scores, saving throws, skills, senses, proficiencies, features and feats.",
              media: { src: attributesImage, alt: "Attributes tab showing ability scores and skills", caption: "Bonuses and saving throws are already calculated for you." },
            },
            {
              title: "Inventory",
              body: "Equip weapons and armour, spend consumables, and update quantities and money with the plus and minus controls.",
              media: { src: inventoryImage, alt: "Inventory tab with equipment, consumables and currency", caption: "Equipment and quantities stay together in Inventory." },
            },
            {
              title: "Story",
              body: "See the portrait, gallery, description, background and personal notes.",
              media: { src: storyImage, alt: "Story tab with portrait and gallery", caption: "Images appear here when you open a character folder." },
            },
          ],
        },
        {
          title: "Useful actions during a game",
          bullets: [
            "Tap an attack or spell to open all of its details.",
            "Tap +, −, Damage or Heal once for a single step, or keep holding for faster repeated changes. Sliding your finger scrolls without changing the value.",
            "Use Short rest or Long rest to recover everything configured for that rest.",
            "Tap the large floating die at the bottom right whenever you need a roll.",
            "Use + condition and Inspiration in Play to keep the current situation visible.",
          ],
        },
        {
          title: "Roll and move dice",
          intro: "The large dice button floats at the bottom right by default. In Settings → Dice button you can move it to the bottom left or put it in the top bar.",
          bullets: [
            "Tap the dice button, then choose the die you want. The selection menu always stays in front of dice already on the sheet.",
            "Drag a result to move it; tap it to remove it.",
            "Dice stay below the complete top bar, above the bottom status bar, and away from a floating dice button, including when you change Interface scale or browser zoom.",
          ],
        },
      ],
    },
    {
      id: "manage",
      title: "Edit and save",
      summary: "Change the sheet, keep a checkpoint and undo a bad update.",
      sections: [
        {
          title: "Change the character",
          media: {
            src: editImage,
            alt: "Character sheet in Edit mode with editable fields and Add buttons",
            caption: "The highlighted pencil means Edit mode is active.",
          },
          steps: ["Tap {pencil} in the top bar.", "Open the section you need and change its fields.", "Tap {pencil} again when you are done."],
        },
        {
          title: "Keep and restore versions",
          bullets: [
            "Save version creates a checkpoint. You can give it a short title or leave it unnamed.",
            "Versions shows your checkpoints. From there you can restore one or delete it.",
            "Before restoring, JUGALE asks whether you also want to keep the current state.",
          ],
          details: [{ title: "I cannot find Save version", paragraphs: ["Versions are available when JUGALE can save directly in the character folder. Open the complete folder instead of a single exported copy."] }],
        },
        {
          title: "Make sure your changes are kept",
          intro: "A character opened from its folder is saved as you work. If JUGALE offers Export JSON instead, use it before closing and keep the downloaded file.",
        },
      ],
    },
    {
      id: "chatbots",
      title: "Update with a chatbot",
      summary: "Send the right material to the chatbot you already use and bring the result back.",
      sections: [
        {
          title: "Choose what you want to do",
          intro: "Open {book} and choose what you want to do. JUGALE prepares everything for the chatbot you already use.",
          media: {
            src: promptsImage,
            alt: "Prompts page with character parameters and prompt actions",
            caption: "Use {book} in the top bar to open Prompts.",
          },
          bullets: [
            "Create starts a new character.",
            "Level up changes the open character after a level gain.",
            "Validate checks and repairs a character.",
            "Migrate updates a character made for an older JUGALE format.",
            "Custom adds your own request.",
          ],
        },
        {
          title: "On Android",
          flow: ["Open Prompts", "Tap Share", "Choose a chatbot", "Finish the update", "Share character.json back to JUGALE"],
          intro: "To send the material immediately, tap Share and choose the chatbot. You can use Download instead as described below: it is available on Android too. When the chatbot has finished, download the complete character.json. In Files or Downloads, share that file and choose JUGALE or JUGALE Dev. JUGALE always shows a preview before changing anything.",
          steps: ["If a character is already open, JUGALE proposes its folder as the destination. Check both names before continuing.", "If no character is open, tap Choose character folder and select the folder you want to update.", "Use Choose another character when the proposed destination is not the right one.", "Confirm only when the received character and destination are correct. The folder's existing images remain in place."],
          details: [{ title: "The chatbot returned JSON as a message, not a file", paragraphs: ["Copy the complete JSON into a plain-text file named character.json, then share that file to JUGALE."] }],
        },
        {
          title: "Download one file on any device",
          intro: "Download is available on web, desktop and Android. Use it when you want to attach one file to the chatbot instead of sharing directly from the app.",
          steps: ["Open Prompts and choose the task.", "Select Download beside that prompt. JUGALE saves a text file with the prompt and current JSON Schema.", "If a character is open, the file also includes its complete character.json. Migrate additionally includes the schema changelog.", "Attach the text file in your chatbot conversation.", "Save the final answer as character.json, then import it as described below."],
          bullets: ["You can use Download without opening a character: the file still contains the prompt and schema, but omits character.json."],
        },
        {
          title: "Import the returned character",
          intro: "Use Import character JSON in the top bar on web, desktop or Android. JUGALE previews the selected file before saving or replacing anything.",
          steps: ["Save the chatbot's complete answer as a .json file.", "Select Import character JSON and choose that file.", "Check the character name, schema version, errors and warnings in the preview.", "If a character is open, choose Apply to replace its character.json. Existing images stay in place; when version history is enabled, JUGALE first saves the current character in Versions.", "If no character is open, choose Character folder and select a truly empty folder. JUGALE creates character.json there only after you confirm."],
          bullets: ["Apply and Create stay disabled until the selected JSON is valid and supported by this JUGALE version.", "Creating a character folder enables folder images and Versions immediately. A non-empty folder without character.json is rejected.", "Writable folder creation is available on Chromium-based browsers, desktop and Android; other browsers explain the limitation."],
        },
      ],
    },
    {
      id: "files",
      title: "Add images and manage files",
      summary: "Add a portrait, move a complete character and understand Recent.",
      sections: [
        {
          title: "Add a portrait or gallery",
          media: {
            src: storyImage,
            alt: "Story tab showing a portrait and image thumbnails",
            caption: "The first image alphabetically becomes the portrait; the others form the gallery.",
          },
          steps: ["Open the character folder on your device.", "Create an images folder beside character.json if it does not exist.", "Put your images inside and give them ordered names such as 01-portrait.jpg and 02-party.png.", "Reopen the character folder in JUGALE."],
        },
        {
          title: "What to copy when you move a character",
          files: [
            { name: "character.json", description: "The character itself. Always keep this file." },
            { name: "images/", description: "Optional portrait and gallery." },
            { name: "history/", description: "Optional saved versions. Copy it if you want to keep them." },
          ],
          intro: "Inside a complete character folder you will find the items below. Copy the whole folder when you want the same character, images and versions on another device.",
        },
        {
          title: "Recent characters",
          bullets: ["Tap a Recent entry to reopen it quickly. If access has expired, select the file or folder again.", "Use Clear to remove entries and any copies stored in Recent. Your original files stay in place.", "Open Privacy from the welcome screen to learn what JUGALE keeps on your device."],
          links: [{ topicId: "manage", label: "How versions work" }],
        },
      ],
    },
    {
      id: "json",
      title: "Advanced: JSON and schema",
      summary: "For people who want to edit character.json by hand or use an external editor.",
      sections: [
        {
          title: "You can usually skip this section",
          intro: "The normal sheet and Edit mode are enough for everyday use. Raw JSON is useful only when you want direct control over the source file.",
        },
        {
          title: "Edit the source directly",
          media: {
            src: rawJsonImage,
            alt: "Raw JSON editor showing a valid character file",
            caption: "The editor reports whether the JSON is valid before you return to the sheet.",
          },
          steps: ["Open Raw JSON from the top bar.", "Make your change without removing unrelated sections.", "Fix every syntax or validation error shown by the editor, then close it to return to the sheet."],
          details: [
            { title: "Why the status says Not saved", paragraphs: ["JUGALE keeps an invalid draft so you can correct it, but does not replace character.json until the draft validates. A file created by a newer JUGALE version is protected from changes and can be exported unchanged."] },
            { title: "Smallest valid example", paragraphs: ["{ \"meta\": { \"name\": \"My character\" } }"] },
          ],
        },
        {
          title: "Use the JSON Schema",
          intro: "Download character.schema.json from Prompts when an editor or chatbot needs the exact list of accepted fields. It describes the file; it is not your character.",
          bullets: ["Keep character.json as the file you play with.", "Export or save a version before a large manual change.", "If a file no longer opens, restore a version or correct the JSON syntax in a text editor."],
        },
        {
          title: "Rules content, licences and privacy",
          intro: "JUGALE is independent and is not affiliated with, endorsed, sponsored or approved by Wizards of the Coast. Bundled examples use SRD 5.1 (the 2014 rules) under CC BY 4.0; SRD 5.2.1 is a different revised rules line and must be named explicitly. Your files remain yours, and JUGALE has no account, advertising or analytics backend.",
          details: [
            {
              title: "SRD 5.1 attribution and changes",
              paragraphs: [
                "This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.",
                "JUGALE selects, shortens, translates, adapts and structurally encodes portions of that material. It relies on CC BY 4.0 for SRD material, not on the Fan Content Policy.",
              ],
            },
            {
              title: "External content and chatbots",
              paragraphs: ["You are responsible for content and links you add. JUGALE does not retrieve linked pages. Content leaves JUGALE only when you explicitly export or share it; the receiving service's terms and privacy policy then apply."],
            },
            {
              title: "Software and dependency licences",
              paragraphs: ["JUGALE code is MIT-licensed. Project example/documentation images have separate CC BY 4.0 terms. Every build includes THIRD_PARTY_NOTICES.txt and an SPDX SBOM listing the exact locked JavaScript and Rust dependency set and their own licences."],
            },
          ],
        },
      ],
    },
  ],
});
