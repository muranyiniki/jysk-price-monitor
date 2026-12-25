const puppeteer = require("puppeteer");

// BEÁLLÍTÁSOK
const FOTEL_URL =
  "https://jysk.hu/nappali/fotelek/fotel-hundested-tortfeher-teddy-pluss-szovet-natur-tolgyszin";
const DISCORD_WEBHOOK_URL =
  "https://discordapp.com/api/webhooks/1522968378187452467/XsfRmPZutHfR9iXXyIuSlXto1elj311O3kntaz-RkI98uG5F6rR64LadBdt4OrNVDs8B";
const ALAP_AR = 59900;

async function checkPrice() {
  console.log("Böngésző indítása...");

  // Elindítjuk a háttérben futó böngészőt - hozzáadva a felhőhöz szükséges paraméterek
  const browser = await puppeteer.launch({
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-gpu",
      "--single-process", // Ez a kapcsoló létfontosságú a GitHub Linux szerverének!
    ],
  });

  const page = await browser.newPage();

  await page.setUserAgent(
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  );

  try {
    console.log("JYSK oldal betöltése...");
    // A domcontentloaded gyorsabb és stabilabb felhőben, mint a networkidle2
    await page.goto(FOTEL_URL, {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });

    console.log("Várunk 5 másodpercet a dinamikus adatok betöltődésére...");
    await new Promise((r) => setTimeout(r, 5000));

    console.log("Ár kikeresése univerzális és rugalmas módszerrel...");

    // Nem bízunk egyetlen osztályban, hanem a böngészőben futtatva több lehetőséget is végigpróbálunk
    const priceText = await page.evaluate(() => {
      const selectors = [
        ".product-price-value",
        ".product-price__price",
        '[data-testid="product-price"]',
        ".price-value",
        ".price",
      ];

      for (let selector of selectors) {
        const el = document.querySelector(selector);
        if (el && el.innerText.trim()) {
          return el.innerText;
        }
      }

      // Végső mentőöv: megkeressük az első olyan elemet, amiben a 'Ft' szöveg szerepel
      const spans = Array.from(document.querySelectorAll("span, div"));
      const priceSpan = spans.find(
        (el) =>
          el.innerText &&
          el.innerText.includes("Ft") &&
          el.innerText.length < 20,
      );
      return priceSpan ? priceSpan.innerText : null;
    });

    if (!priceText) {
      throw new Error(
        "Nem sikerült megtalálni az árat az oldalon! Lehet, hogy módosult a JYSK szerkezete.",
      );
    }

    // Csak a számokat tartjuk meg
    const currentPrice = parseInt(priceText.replace(/[^0-9]/g, ""));

    console.log(`Siker! A fotel jelenlegi ára: ${currentPrice} Ft`);

    // Vizsgálat: alacsonyabb vagy egyenlő az ár, mint a limitünk?
    if (currentPrice < ALAP_AR) {
      console.log("Az ár megfelelő! Értesítés küldése Discordra...");
      await sendDiscordMessage(currentPrice);
    } else {
      console.log("Még nem elég olcsó, nem küldünk értesítést.");
    }
  } catch (error) {
    console.error("Hiba történt a futás során:", error);
  } finally {
    await browser.close();
    console.log("Böngésző bezárva.");
  }
}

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

checkPrice();
