const products = [
    { id: "graphic", name: "Gradient Graphic T-shirt", type: "T-shirts", style: "Casual", image: "images/sweater.jpg", price: 145, oldPrice: 180, rating: 4.5, color: "White", colors: ["White", "Blue", "Black"], sizes: ["S", "M", "L", "XL"], isNew: true },
    { id: "shirt", name: "Checkered Shirt", type: "Shirts", style: "Formal", image: "images/checkered-shirt.jpg", price: 180, oldPrice: 220, rating: 4.2, color: "White", colors: ["White", "Blue", "Black"], sizes: ["S", "M", "L", "XL"], isNew: false },
    { id: "jeans", name: "Skinny Fit Jeans", type: "Jeans", style: "Casual", image: "images/blue-jeans.jpg", price: 240, oldPrice: 260, rating: 4.7, color: "Blue", colors: ["Blue", "Black", "Navy"], sizes: ["S", "M", "L", "XL"], isNew: false },
    { id: "tee", name: "Essential Cotton T-shirt", type: "T-shirts", style: "Casual", image: "images/graphic-tee.jpg", price: 120, oldPrice: 150, rating: 4.4, color: "White", colors: ["White", "Black", "Green"], sizes: ["S", "M", "L", "XL"], isNew: true },
    { id: "jacket", name: "Classic Leather Jacket", type: "Outerwear", style: "Party", image: "images/jacket.jpg", price: 225, oldPrice: 250, rating: 4.8, color: "Black", colors: ["Black", "Brown"], sizes: ["S", "M", "L", "XL"], isNew: true },
    { id: "dress", name: "Red Evening Dress", type: "Dresses", style: "Party", image: "images/dress.jpg", price: 190, oldPrice: 230, rating: 4.6, color: "Red", colors: ["Red", "Black"], sizes: ["XS", "S", "M", "L"], isNew: true },
    { id: "model", name: "Everyday Graphic Tee", type: "T-shirts", style: "Gym", image: "images/fashion.jpg", price: 130, oldPrice: 0, rating: 4.1, color: "Red", colors: ["Red", "Black", "White"], sizes: ["S", "M", "L", "XL"], isNew: false },
    { id: "dark-jeans", name: "Straight Leg Jeans", type: "Jeans", style: "Casual", image: "images/jeans.jpg", price: 160, oldPrice: 0, rating: 4.3, color: "Blue", colors: ["Blue", "Black"], sizes: ["S", "M", "L", "XL"], isNew: false }
];

const storageKey = "shopco-cart";
const promoKey = "shopco-promo";
const defaultCart = [
    { id: "graphic", quantity: 1, size: "L", color: "White" },
    { id: "shirt", quantity: 1, size: "M", color: "White" },
    { id: "jeans", quantity: 1, size: "L", color: "Blue" }
];
let noticeTimer;
let productChoice = { size: "M", color: "White", quantity: 1 };
let categoryPage = 1;
let chosenColor = "";
let chosenSize = "";

function escapeText(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
}

function money(value) {
    return "$" + Number(value).toFixed(0);
}

function cartItemKey(item) {
    return encodeURIComponent([item.id, item.size, item.color].join("|"));
}

function showNotice(message) {
    const notice = document.querySelector(".notice");
    if (!notice) return;
    notice.textContent = message;
    notice.classList.add("show");
    window.clearTimeout(noticeTimer);
    noticeTimer = window.setTimeout(function () {
        notice.classList.remove("show");
    }, 3200);
}

function saveCart(cart) {
    try {
        localStorage.setItem(storageKey, JSON.stringify(cart));
    } catch (error) {
        showNotice("Your browser could not save the cart on this device.");
    }
}

function readCart() {
    let saved;
    try {
        saved = localStorage.getItem(storageKey);
    } catch (error) {
        showNotice("Cart storage is unavailable in this browser.");
        return [];
    }

    if (saved === null) {
        saveCart(defaultCart);
        return defaultCart.slice();
    }

    try {
        const cart = JSON.parse(saved);
        if (!Array.isArray(cart)) throw new Error("Cart data is not a list.");
        return cart.filter(function (item) {
            return products.some(function (product) { return product.id === item.id; })
                && Number.isInteger(item.quantity) && item.quantity > 0;
        });
    } catch (error) {
        showNotice("Saved cart data could not be read. Starting with an empty cart.");
        return [];
    }
}

function writeCart(cart) {
    saveCart(cart);
    updateCartCount(cart);
    renderCart();
}

function updateCartCount(cart) {
    const count = cart.reduce(function (total, item) { return total + item.quantity; }, 0);
    document.querySelectorAll(".cart-count").forEach(function (badge) {
        badge.textContent = count;
    });
}

function cardMarkup(product) {
    const price = product.oldPrice
        ? `<p class="card-price">${money(product.price)} <del>${money(product.oldPrice)}</del> <span class="discount">-${Math.round((1 - product.price / product.oldPrice) * 100)}%</span></p>`
        : `<p class="card-price">${money(product.price)}</p>`;
    return `<article class="product-card">
        <a class="product-pic" href="product.html?id=${encodeURIComponent(product.id)}"><img src="${product.image}" alt="${escapeText(product.name)}"></a>
        <h3><a href="product.html?id=${encodeURIComponent(product.id)}">${escapeText(product.name)}</a></h3>
        <p class="rating"><span class="stars" aria-label="${product.rating} out of 5 stars">★★★★★</span> ${product.rating}/5</p>
        ${price}
    </article>`;
}

function renderHome() {
    const newGrid = document.getElementById("new-products");
    const topGrid = document.getElementById("top-products");
    if (newGrid) newGrid.innerHTML = products.filter(function (product) { return product.isNew; }).slice(0, 4).map(cardMarkup).join("");
    if (topGrid) topGrid.innerHTML = products.slice().sort(function (a, b) { return b.rating - a.rating; }).slice(0, 4).map(cardMarkup).join("");
}

function renderCategory() {
    const grid = document.getElementById("category-products");
    if (!grid) return;

    const params = new URLSearchParams(window.location.search);
    const query = (params.get("q") || "").trim().toLowerCase();
    const filter = params.get("filter");
    const style = params.get("style");
    const checkedTypes = Array.from(document.querySelectorAll('input[name="type"]:checked')).map(function (input) { return input.value; });
    const checkedStyles = Array.from(document.querySelectorAll('input[name="style"]:checked')).map(function (input) { return input.value; });
    const maxPrice = Number(document.getElementById("price-filter").value);
    const sort = document.getElementById("sort-products").value;

    let list = products.filter(function (product) {
        const matchesQuery = !query || product.name.toLowerCase().includes(query) || product.type.toLowerCase().includes(query);
        const matchesFilter = filter === "new" ? product.isNew : filter === "sale" ? product.oldPrice > 0 : true;
        const matchesStyle = (!style || product.style === style) && (!checkedStyles.length || checkedStyles.includes(product.style));
        const matchesType = !checkedTypes.length || checkedTypes.includes(product.type);
        const matchesPrice = product.price <= maxPrice;
        const matchesColor = !chosenColor || product.colors.includes(chosenColor);
        const matchesSize = !chosenSize || product.sizes.includes(chosenSize);
        return matchesQuery && matchesFilter && matchesStyle && matchesType && matchesPrice && matchesColor && matchesSize;
    });

    if (sort === "low") list.sort(function (a, b) { return a.price - b.price; });
    if (sort === "high") list.sort(function (a, b) { return b.price - a.price; });
    if (sort === "rating") list.sort(function (a, b) { return b.rating - a.rating; });

    const perPage = 6;
    const pageCount = Math.max(1, Math.ceil(list.length / perPage));
    categoryPage = Math.min(categoryPage, pageCount);
    const pageItems = list.slice((categoryPage - 1) * perPage, categoryPage * perPage);
    grid.innerHTML = pageItems.map(cardMarkup).join("");
    document.getElementById("empty-products").hidden = list.length !== 0;
    document.getElementById("results-text").textContent = query
        ? `${list.length} results for "${params.get("q")}"`
        : `Showing ${list.length} products`;

    const title = style || (filter === "sale" ? "On Sale" : filter === "new" ? "New Arrivals" : "Casual");
    document.querySelector(".list-head h1").textContent = title;
    document.querySelector(".path span:last-child").textContent = title;

    const pageControls = document.querySelector(".pages");
    pageControls.querySelector("span").textContent = `${categoryPage} / ${pageCount}`;
    pageControls.querySelector('[data-page-step="-1"]').disabled = categoryPage <= 1;
    pageControls.querySelector('[data-page-step="1"]').disabled = categoryPage >= pageCount;
    pageControls.hidden = list.length <= perPage;
    document.getElementById("price-value").textContent = money(maxPrice);
}

function getProduct() {
    const id = new URLSearchParams(window.location.search).get("id");
    return products.find(function (product) { return product.id === id; });
}

function renderProduct() {
    const root = document.getElementById("product-view");
    if (!root) return;
    const product = getProduct();
    if (!product) {
        document.title = "Product not found | SHOP.CO";
        document.getElementById("product-crumb").textContent = "Not found";
        root.innerHTML = `<section class="empty-cart"><h2>Product not found</h2><p>That item is not in this shop.</p><a class="black-button" href="category.html">Browse products</a></section>`;
        document.getElementById("related-products").innerHTML = "";
        return;
    }

    productChoice = { size: product.sizes[1] || product.sizes[0], color: product.color, quantity: 1 };
    document.title = `${product.name} | SHOP.CO`;
    document.getElementById("product-crumb").textContent = product.name;
    const price = product.oldPrice
        ? `<p class="card-price">${money(product.price)} <del>${money(product.oldPrice)}</del> <span class="discount">-${Math.round((1 - product.price / product.oldPrice) * 100)}%</span></p>`
        : `<p class="card-price">${money(product.price)}</p>`;
    const colors = product.colors.map(function (color) {
        return `<button type="button" class="${colorClass(color)}${color === productChoice.color ? " selected" : ""}" data-product-color="${escapeText(color)}" aria-label="${escapeText(color)}"></button>`;
    }).join("");
    const sizes = product.sizes.map(function (size) {
        return `<button type="button" class="${size === productChoice.size ? "selected" : ""}" data-product-size="${escapeText(size)}">${escapeText(size)}</button>`;
    }).join("");

    root.innerHTML = `<section class="product-view">
        <div class="product-gallery"><img src="${product.image}" alt="${escapeText(product.name)}"></div>
        <div class="product-info">
            <h1>${escapeText(product.name)}</h1>
            <p class="rating"><span class="stars">★★★★★</span> ${product.rating}/5</p>
            ${price}
            <p class="product-description">This comfortable, carefully made piece is easy to wear and style. Choose your favourite colour and size, then add it to your cart.</p>
            <div class="choice"><h2>Select color: <span id="selected-color">${escapeText(productChoice.color)}</span></h2><div class="product-colors">${colors}</div></div>
            <div class="choice"><h2>Choose size: <span id="selected-size">${escapeText(productChoice.size)}</span></h2><div class="product-sizes">${sizes}</div></div>
            <div class="buy-row"><div class="quantity"><button type="button" data-product-qty="-1" aria-label="Decrease quantity">−</button><span id="product-quantity">1</span><button type="button" data-product-qty="1" aria-label="Increase quantity">+</button></div><button class="add-cart" type="button" data-add-product="${product.id}">Add to Cart</button></div>
        </div>
    </section>
    <section class="review">
        <h2>Customer reviews</h2><div class="stars">★★★★★</div>
        <p>Customers love the fit and feel of this style. This demo page does not collect or submit reviews.</p>
    </section>`;

    const related = document.getElementById("related-products");
    related.innerHTML = products.filter(function (item) { return item.id !== product.id; }).slice(0, 4).map(cardMarkup).join("");
}

function colorClass(color) {
    const colors = { Green: "green", Red: "red", Yellow: "yellow", Blue: "blue", Navy: "navy", Purple: "purple", Pink: "pink", White: "white", Black: "black", Orange: "orange", Brown: "brown" };
    return colors[color] || "black";
}

function renderCart() {
    const root = document.getElementById("cart-view");
    if (!root) return;
    const cart = readCart();
    updateCartCount(cart);
    if (cart.length === 0) {
        root.innerHTML = `<section class="empty-cart"><h2>Your cart is empty</h2><p>Find something you love and it will show up here.</p><a class="black-button" href="category.html">Continue shopping</a></section>`;
        return;
    }

    const subtotal = cart.reduce(function (sum, item) {
        const product = products.find(function (candidate) { return candidate.id === item.id; });
        return sum + product.price * item.quantity;
    }, 0);
    const promo = localStorage.getItem(promoKey) === "EXTRA10";
    const discountPercent = promo ? 30 : 20;
    const discount = Math.round(subtotal * discountPercent / 100);
    const delivery = 15;
    const total = subtotal - discount + delivery;
    const items = cart.map(function (item) {
        const product = products.find(function (candidate) { return candidate.id === item.id; });
        return `<article class="item">
            <a class="photo" href="product.html?id=${encodeURIComponent(product.id)}"><img src="${product.image}" alt="${escapeText(product.name)}"></a>
            <div class="info"><h2><a href="product.html?id=${encodeURIComponent(product.id)}">${escapeText(product.name)}</a></h2>
                <p class="detail">Size: <span>${escapeText(item.size)}</span></p><p class="detail">Color: <span>${escapeText(item.color)}</span></p>
                <p class="price">${money(product.price)}${product.oldPrice ? ` <del>${money(product.oldPrice)}</del>` : ""}</p>
            </div>
            <div class="controls"><button class="delete" type="button" data-remove="${cartItemKey(item)}" aria-label="Remove ${escapeText(product.name)}">×</button>
                <div class="count"><button type="button" data-change="${cartItemKey(item)}" data-step="-1" aria-label="Decrease ${escapeText(product.name)} quantity">−</button><span>${item.quantity}</span><button type="button" data-change="${cartItemKey(item)}" data-step="1" aria-label="Increase ${escapeText(product.name)} quantity">+</button></div>
            </div>
        </article>`;
    }).join("");

    root.innerHTML = `<section class="items" aria-label="Items in your cart">${items}</section>
        <aside class="order"><h2>Order Summary</h2>
            <div class="line"><span>Subtotal</span><strong>${money(subtotal)}</strong></div>
            <div class="line discount-line"><span>Discount (-${discountPercent}%)</span><strong>-${money(discount)}</strong></div>
            <div class="line"><span>Delivery Fee</span><strong>${money(delivery)}</strong></div>
            <div class="final"><span>Total</span><strong>${money(total)}</strong></div>
            <form class="promo"><label class="code"><img src="images/discount.png" alt=""><input type="text" name="promo" placeholder="Add promo code" value="${promo ? "EXTRA10" : ""}" aria-label="Promo code"></label><button type="submit" class="apply">Apply</button></form>
            <p class="promo-message" id="promo-message" aria-live="polite"></p>
            <button type="button" class="checkout" id="checkout-button">Go to Checkout <span aria-hidden="true">→</span></button>
            <p class="checkout-message" id="checkout-message" hidden></p>
        </aside>`;
}

function addToCart(id, quantity, size, color) {
    const cart = readCart();
    const found = cart.find(function (item) { return item.id === id && item.size === size && item.color === color; });
    if (found) {
        found.quantity += quantity;
    } else {
        cart.push({ id: id, quantity: quantity, size: size, color: color });
    }
    writeCart(cart);
    showNotice("Added to your cart.");
}

function updateCategoryPage() {
    categoryPage = 1;
    renderCategory();
}

document.addEventListener("submit", function (event) {
    const form = event.target;
    if (form.matches(".search")) {
        event.preventDefault();
        const query = form.querySelector('input[name="q"]').value.trim();
        window.location.href = query ? `category.html?q=${encodeURIComponent(query)}` : "category.html";
    }

    if (form.matches(".news-form")) {
        event.preventDefault();
        const message = form.querySelector(".form-message");
        message.textContent = "Thanks! Newsletter signup is a demo and is not sent anywhere.";
        form.reset();
    }

    if (form.matches(".promo")) {
        event.preventDefault();
        const input = form.querySelector('input[name="promo"]');
        const message = document.getElementById("promo-message");
        const code = input.value.trim().toUpperCase();
        if (code === "EXTRA10") {
            localStorage.setItem(promoKey, code);
            renderCart();
            document.getElementById("promo-message").textContent = "Extra 10% discount applied.";
        } else {
            localStorage.removeItem(promoKey);
            renderCart();
            document.getElementById("promo-message").textContent = "Code not found. Try EXTRA10.";
        }
    }
});

document.addEventListener("input", function (event) {
    if (event.target.id === "price-filter") updateCategoryPage();
});

document.addEventListener("change", function (event) {
    if (event.target.matches('input[name="type"], input[name="style"], #sort-products')) updateCategoryPage();
});

document.addEventListener("click", function (event) {
    const target = event.target.closest("button");
    if (!target) return;

    if (target.matches(".close")) {
        const bar = document.getElementById("offer-bar");
        if (bar) bar.hidden = true;
    }

    if (target.matches(".account")) {
        showNotice("Account features need a server and are not part of this demo.");
    }

    if (target.matches(".small-search")) {
        const search = document.querySelector(".head > .search");
        if (search) {
            search.classList.toggle("open");
            if (search.classList.contains("open")) search.querySelector("input").focus();
        }
    }

    if (target.matches("[data-product-size]")) {
        productChoice.size = target.dataset.productSize;
        document.querySelectorAll("[data-product-size]").forEach(function (button) { button.classList.toggle("selected", button === target); });
        document.getElementById("selected-size").textContent = productChoice.size;
    }

    if (target.matches("[data-product-color]")) {
        productChoice.color = target.dataset.productColor;
        document.querySelectorAll("[data-product-color]").forEach(function (button) { button.classList.toggle("selected", button === target); });
        document.getElementById("selected-color").textContent = productChoice.color;
    }

    if (target.matches("[data-product-qty]")) {
        productChoice.quantity = Math.max(1, productChoice.quantity + Number(target.dataset.productQty));
        document.getElementById("product-quantity").textContent = productChoice.quantity;
    }

    if (target.matches("[data-add-product]")) {
        addToCart(target.dataset.addProduct, productChoice.quantity, productChoice.size, productChoice.color);
    }

    if (target.matches("[data-remove]")) {
        writeCart(readCart().filter(function (item) { return cartItemKey(item) !== target.dataset.remove; }));
        showNotice("Item removed from your cart.");
    }

    if (target.matches("[data-change]")) {
        const cart = readCart();
        const item = cart.find(function (entry) { return cartItemKey(entry) === target.dataset.change; });
        if (item) item.quantity += Number(target.dataset.step);
        writeCart(cart.filter(function (entry) { return entry.quantity > 0; }));
    }

    if (target.matches("#checkout-button")) {
        const message = document.getElementById("checkout-message");
        message.hidden = false;
        message.textContent = "Checkout is a visual demo. No payment or order is processed.";
    }

    if (target.matches(".mobile-filters")) {
        document.getElementById("filters").classList.add("open");
    }

    if (target.matches(".apply-filters")) {
        updateCategoryPage();
        showNotice("Filters applied.");
    }

    if (target.matches(".filter-close") || target.matches(".apply-filters")) {
        document.getElementById("filters").classList.remove("open");
    }

    if (target.matches(".color")) {
        chosenColor = target.classList.contains("selected") ? "" : target.dataset.color;
        document.querySelectorAll(".color").forEach(function (button) { button.classList.toggle("selected", button.dataset.color === chosenColor); });
        updateCategoryPage();
    }

    if (target.matches("[data-size]")) {
        chosenSize = target.classList.contains("selected") ? "" : target.dataset.size;
        document.querySelectorAll("[data-size]").forEach(function (button) { button.classList.toggle("selected", button.dataset.size === chosenSize); });
        updateCategoryPage();
    }

    if (target.matches(".clear-filters")) {
        document.querySelectorAll('input[name="type"], input[name="style"]').forEach(function (input) { input.checked = false; });
        document.getElementById("price-filter").value = "300";
        document.getElementById("sort-products").value = "popular";
        chosenColor = "";
        chosenSize = "";
        document.querySelectorAll(".color, [data-size]").forEach(function (button) { button.classList.remove("selected"); });
        updateCategoryPage();
    }

    if (target.matches("[data-page-step]")) {
        categoryPage += Number(target.dataset.pageStep);
        renderCategory();
    }
});

document.addEventListener("DOMContentLoaded", function () {
    const cart = readCart();
    updateCartCount(cart);
    renderHome();
    renderCategory();
    renderProduct();
    renderCart();

    if (document.body.dataset.page === "category") {
        const style = new URLSearchParams(window.location.search).get("style");
        const filter = new URLSearchParams(window.location.search).get("filter");
        if (style) document.querySelector(".list-head h1").textContent = style;
        if (filter === "new") document.querySelector(".list-head h1").textContent = "New Arrivals";
        if (filter === "sale") document.querySelector(".list-head h1").textContent = "On Sale";
    }
});
