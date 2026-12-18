const API_BASE_URL = "https://razorpay-payment-system-bs0i.onrender.com/api";

const courseList = document.querySelector("#courseList");
const statusMessage = document.querySelector("#statusMessage");
const studentForm = document.querySelector("#studentForm");
const studentNameInput = document.querySelector("#studentName");
const studentEmailInput = document.querySelector("#studentEmail");
const summaryTitle = document.querySelector("#summaryTitle");
const summaryDescription = document.querySelector("#summaryDescription");
const summaryStudent = document.querySelector("#summaryStudent");
const summaryEmail = document.querySelector("#summaryEmail");
const summaryPrice = document.querySelector("#summaryPrice");
const payButton = document.querySelector("#payButton");
const payButtonText = document.querySelector("#payButtonText");
const courseCount = document.querySelector("#courseCount");
const toast = document.querySelector("#toast");

let courses = [];
let razorpayKeyId = "";
let selectedCourseId = "";
let isSubmitting = false;

const courseDetails = {
  "java-spring": { category: "BACKEND DEVELOPMENT", duration: "6 WEEKS", level: "INTERMEDIATE", icon: "⌘", visual: "visual-java" },
  "kafka-basics": { category: "EVENT-DRIVEN SYSTEMS", duration: "4 WEEKS", level: "BEGINNER", icon: "◉", visual: "visual-kafka" },
  "fullstack-web": { category: "WEB DEVELOPMENT", duration: "8 WEEKS", level: "BEGINNER", icon: "⌘", visual: "visual-web" }
};

function formatINR(amount) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(amount) || 0);
}
function showToast(message, isError = false) {
  toast.textContent = message;
  toast.classList.toggle("error", isError);
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 3500);
}
function setStatus(message = "", isError = false) {
  statusMessage.textContent = message;
  statusMessage.style.color = isError ? "#bd4d4d" : "#777486";
}
function getSelectedCourse() {
  return courses.find(course => course.id === selectedCourseId);
}
function updateSummary() {
  const course = getSelectedCourse();
  const name = studentNameInput.value.trim();
  const email = studentEmailInput.value.trim();
  summaryTitle.textContent = course ? course.title : "No course selected";
  summaryDescription.textContent = course ? course.description : "Choose a course above to get started.";
  summaryStudent.textContent = name || "—";
  summaryEmail.textContent = email || "—";
  summaryPrice.textContent = course ? formatINR(course.amountInPaise) : "₹0";
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const canPay = Boolean(course && name.length >= 2 && validEmail && razorpayKeyId && !isSubmitting);
  payButton.disabled = !canPay;
  payButtonText.textContent = isSubmitting ? "Please wait…" : !course ? "Select a course to continue" : !name || !validEmail ? "Enter your details to continue" : "Continue to secure payment";
}
function renderCourses() {
  if (!Array.isArray(courses) || courses.length === 0) {
    courseList.innerHTML = '<div class="loading-card"><p>No courses are available right now. Please refresh in a moment.</p></div>';
    return;
  }
  courseCount.textContent = `${String(courses.length).padStart(2, "0")} CURATED LEARNING PATHS`;
  courseList.innerHTML = courses.map((course, index) => {
    const details = courseDetails[String(course.id).toLowerCase()] || { category: "PRACTICAL LEARNING", duration: "SELF PACED", level: "ALL LEVELS", icon: "✳", visual: "visual-generic" };
    const selected = course.id === selectedCourseId;
    return `
      <article class="course-card ${selected ? "selected" : ""}" data-course-id="${escapeAttribute(course.id)}" tabindex="0" role="button" aria-pressed="${selected}">
        <div class="course-visual ${details.visual}">
          <span class="course-category">${details.category}</span>
          <span class="visual-icon">${details.icon}</span>
          <span class="visual-number">0${index + 1} / SKILL PATH</span>
        </div>
        <div class="course-content">
          <div class="course-meta"><span>${details.duration}</span><span class="course-level">${details.level}</span></div>
          <h3>${escapeHTML(course.title)}</h3>
          <p>${escapeHTML(course.description || "Build practical skills with a focused learning path.")}</p>
          <div class="course-card-bottom"><div class="course-price">${formatINR(course.amountInPaise)} <small>/ course</small></div><button class="select-course" type="button" aria-label="Select ${escapeAttribute(course.title)}">${selected ? "✓" : "↗"}</button></div>
        </div>
      </article>`;
  }).join("");

  courseList.querySelectorAll(".course-card").forEach(card => {
    const select = () => selectCourse(card.dataset.courseId);
    card.addEventListener("click", select);
    card.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); select(); }
    });
  });
}
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}
function escapeAttribute(value) { return escapeHTML(value).replace(/`/g, "&#96;"); }
function selectCourse(courseId) {
  selectedCourseId = courseId;
  renderCourses();
  updateSummary();
  setStatus("");
  document.querySelector("#checkout").scrollIntoView({ behavior: "smooth", block: "center" });
}
async function fetchJSON(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { "Content-Type": "application/json", ...(options.headers || {}) } });
  const raw = await response.text();
  let data = {};
  try { data = raw ? JSON.parse(raw) : {}; } catch { data = { message: raw }; }
  if (!response.ok) throw new Error(data.message || data.error || `Request failed (${response.status})`);
  return data;
}
async function loadInitialData() {
  try {
    const [config, courseData] = await Promise.all([
      fetchJSON(`${API_BASE_URL}/config`),
      fetchJSON(`${API_BASE_URL}/courses`)
    ]);
    razorpayKeyId = config.razorpayKeyId || "";
    courses = Array.isArray(courseData) ? courseData : [];
    renderCourses();
    updateSummary();
    if (!razorpayKeyId) setStatus("Payment configuration is temporarily unavailable. Please try again later.", true);
    else setStatus("");
  } catch (error) {
    console.error("SkillSpring initial data error:", error);
    courseList.innerHTML = '<div class="loading-card"><span class="loader"></span><p>We could not load courses right now. Please refresh in a moment.</p></div>';
    setStatus(error.message || "Unable to connect to the server.", true);
  }
}
async function handlePayment(event) {
  event.preventDefault();
  if (isSubmitting) return;
  const course = getSelectedCourse();
  const studentName = studentNameInput.value.trim();
  const email = studentEmailInput.value.trim();
  if (!course) return showToast("Please select a course first.", true);
  if (studentName.length < 2) return showToast("Please enter your name.", true);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showToast("Please enter a valid email address.", true);
  if (!razorpayKeyId) return showToast("Payment configuration is unavailable. Please refresh.", true);
  if (typeof window.Razorpay !== "function") return showToast("Razorpay Checkout could not load. Please refresh the page.", true);

  isSubmitting = true;
  updateSummary();
  setStatus("Creating your secure payment order…");
  try {
    const order = await fetchJSON(`${API_BASE_URL}/payments/orders`, {
      method: "POST",
      body: JSON.stringify({ courseId: course.id, studentName, email })
    });
    const options = {
      key: order.keyId || razorpayKeyId,
      amount: order.amountInPaise,
      currency: order.currency || "INR",
      name: "SkillSpring",
      description: order.courseTitle || course.title,
      order_id: order.orderId,
      prefill: { name: order.studentName || studentName, email: order.email || email },
      theme: { color: "#7455e8" },
      handler: async function (paymentResponse) {
        setStatus("Verifying your payment…");
        try {
          const verification = await fetchJSON(`${API_BASE_URL}/payments/verify`, {
            method: "POST",
            body: JSON.stringify({
              razorpayOrderId: paymentResponse.razorpay_order_id,
              razorpayPaymentId: paymentResponse.razorpay_payment_id,
              razorpaySignature: paymentResponse.razorpay_signature,
              courseId: course.id,
              studentName,
              email
            })
          });
          const successful = verification.success !== false && verification.verified !== false;
          if (successful) {
            setStatus("Payment verified. Your enrollment request has been received.");
            showToast("Payment verified successfully. Thank you for enrolling!");
          } else {
            setStatus(verification.message || "Payment verification could not be confirmed.", true);
            showToast(verification.message || "Payment verification failed.", true);
          }
        } catch (verificationError) {
          console.error("Payment verification error:", verificationError);
          setStatus("Payment was submitted, but verification could not be confirmed. Please contact support with your payment ID.", true);
          showToast("Payment verification needs attention.", true);
        } finally {
          isSubmitting = false;
          updateSummary();
        }
      },
      modal: {
        ondismiss: function () {
          isSubmitting = false;
          updateSummary();
          setStatus("Checkout closed. You can try again whenever you're ready.");
        }
      }
    };
    if (!options.order_id || !options.amount) throw new Error("The server did not return a valid payment order. Please try again.");
    const checkout = new window.Razorpay(options);
    checkout.on("payment.failed", function (response) {
      isSubmitting = false;
      updateSummary();
      const reason = response.error?.description || "Payment could not be completed.";
      setStatus(reason, true);
      showToast(reason, true);
    });
    checkout.open();
    setStatus("");
  } catch (error) {
    console.error("Payment order error:", error);
    isSubmitting = false;
    updateSummary();
    setStatus(error.message || "Unable to start payment. Please try again.", true);
    showToast(error.message || "Unable to start payment.", true);
  }
}
studentNameInput.addEventListener("input", updateSummary);
studentEmailInput.addEventListener("input", updateSummary);
studentForm.addEventListener("submit", handlePayment);
document.querySelector("#mobileMenu").addEventListener("click", () => {
  document.querySelector("#courses").scrollIntoView({ behavior: "smooth" });
});
loadInitialData();
