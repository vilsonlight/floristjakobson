async function loadFooter() {
  const response = await fetch("/components/footer.txt");
  if (!response.ok) return;

  const html = await response.text();

  if (!html.includes("</footer>")) {
    console.error("Footeri fail on poolik");
    return;
  }

  document.querySelector("footer").outerHTML = html;
}

loadFooter();
