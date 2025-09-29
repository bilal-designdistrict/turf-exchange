document.getElementById("patternForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = document.getElementById("patternName").value.trim();
  const files = document.getElementById("brickFiles").files;
  const bgFile = document.getElementById("bgFile").files[0] || null;

  if (files.length < 5 || files.length > 15) {
    alert("Please upload between 5 and 15 PNGs.");
    return;
  }

  const images = await Promise.all(
    Array.from(files).map(file => {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(file);
      });
    })
  );

  let bgImage = null;
  if (bgFile) {
    bgImage = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(bgFile);
    });
  }

  const patterns = JSON.parse(localStorage.getItem("brickPatterns") || "[]");
  patterns.push({ name, images, background: bgImage });
  localStorage.setItem("brickPatterns", JSON.stringify(patterns));

  alert("Pattern saved successfully!");
  e.target.reset();
});
