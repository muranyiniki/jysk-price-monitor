const puppeteer = require("puppeteer");

// BEÁLLÍTÁSOK: Cseréld ki a saját adataidra!
const FOTEL_URL =
  "https://jysk.hu/nappali/fotelek/fotel-hundested-tortfeher-teddy-pluss-szovet-natur-tolgy?utm_source=google&utm_medium=cpc_shopping_brand&utm_campaign=5.%20JHU%20-%20Shopping%20-%20BG%20%28Brand%20generic%29%20-%20CSS&utm_content=All%20products&utm_term=3640222&gad_source=1&gad_campaignid=10645429669&gbraid=0AAAAADySOwSU49v-_BcFEyiN1txOFItcc&gclid=CjwKCAjwu53SBhAhEiwAJzSLNh3LtSkvjgRUvzHJYQPgtBAWftX4ja_p8KG3OaUc5y45elNeIv0tfBoCEa0QAvD_BwE";
const DISCORD_WEBHOOK_URL =
  "https://discordapp.com/api/webhooks/1522968378187452467/XsfRmPZutHfR9iXXyIuSlXto1elj311O3kntaz-RkI98uG5F6rR64LadBdt4OrNVDs8B";
const ALAP_AR = 59900; // Mi az az ár, ami alatt már értesítést kérsz? (Csak szám!)

async function checkPrice() {
  console.log("Böngésző indítása...");

  // Elindítjuk a háttérben futó böngészőt
  const browser = await puppeteer.launch({
    headless: true, // true = a háttérben fut, false = látni fogod felugrani a krómot
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
    ],
  });

  const page = await browser.newPage();

  // Beállítunk egy valódi böngésző azonosítót, hogy a JYSK ne robotnak lásson minket
  await page.setUserAgent(
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  );

  try {
    console.log("JYSK oldal betöltése...");
    // Megnyitjuk a linket és megvárjuk, amíg a hálózati forgalom elcsendesedik
    await page.goto(FOTEL_URL, { waitUntil: "networkidle2", timeout: 60000 });

    console.log("Ár kikeresése...");
    // Megvárjuk, amíg az árat tartalmazó elem megjelenik a JYSK oldalon.
    // A JYSK jelenleg a '.product-price-value' osztályt használja a fő árhoz.
    const priceSelector = ".product-price-value";
    await page.waitForSelector(priceSelector);

    // Kinyerjük a szöveget az elem belső tartalmából
    const priceText = await page.$eval(priceSelector, (el) => el.innerText);

    // Reguláris kifejezéssel kiszűrjük a betűket és szóközöket, csak a számot tartjuk meg
    // Pl.: "44 900 Ft" -> "44900" -> 44900 (számmá alakítva)
    const currentPrice = parseInt(priceText.replace(/[^0-9]/g, ""));

    console.log(`Siker! A fotel jelenlegi ára: ${currentPrice} Ft`);

    // Vizsgálat: alacsonyabb az ár, mint a megadott limitünk?
    if (currentPrice <= ALAP_AR) {
      console.log("Az ár megfelelő! Értesítés küldése Discordra...");
      await sendDiscordMessage(currentPrice);
    } else {
      console.log("Még nem elég olcsó, nem küldünk értesítést.");
    }
  } catch (error) {
    console.error("Hiba történt a futás során:", error);
  } finally {
    // Fontos: a böngészőt mindig be kell zárni, különben a háttérben nyitva marad és eszi a memóriát
    await browser.close();
    console.log("Böngésző bezárva.");
  }
}

// Segédfüggvény a Discord értesítéshez (beépített Node.js fetch-csel)
async function sendDiscordMessage(price) {
  const message = {
    content: `🚨 **ÁRCSÖKKENÉS!** 🚨\nA kinézett JYSK fotel ára most csak **${price.toLocaleString("hu-HU")} Ft**!\nLink: ${FOTEL_URL}`,
  };

  await fetch(DISCORD_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(message),
  });
}

// A fő függvény lefuttatása
checkPrice();
