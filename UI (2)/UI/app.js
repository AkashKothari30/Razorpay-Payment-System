const API_BASE_URL = "https://razorpay-payment-system-bs0i.onrender.com/api";

const courseList = document.querySelector("#courseList");
const statusMessage = document.querySelector("#statusMessage");
const studentForm = document.querySelector("#studentForm");
const summaryTitle = document.querySelector("#summaryTitle");
const summaryDescription = document.querySelector("#summaryDescription");
const summaryStudent = document.querySelector("#summaryStudent");
const summaryEmail = document.querySelector("#summaryEmail");
const summaryPrice = document.querySelector("#summaryPrice");

let courses = [];
let razorpayKeyId = "";
let selectedCourseId = "";

const courseDetails = {
    "java-spring": {
        label: "Backend development",
        duration: "6 weeks",
        level: "Intermediate",
        accent: "linear-gradient(135deg, #5d50d6, #9585f4)"
    },
    "kafka-basics": {
        label: "Event-driven systems",
        duration: "4 weeks",
        level: "Beginner",
        accent: "linear-gradient(135deg, #db8c36, #e65f70)"
    },
    "fullstack-web": {
        label: "Web development",
        duration: "8 weeks",
        level: "Beginner",
        accent: "linear-gradient(135deg, #287d9c, #5b67cf)"
    }
};

function setStatus(message, type = "") {
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`.trim();
}

function formatRupees(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(amount);
}

async function fetchJson(url, options) {
    const response = await fetch(url, {
        headers: { "Content-Type": "application/json" },
        ...options
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ message: "Request failed" }));
        throw new Error(error.message || "Request failed");
    }

    return response.json();
}

function getCourseDetail(course) {
    return courseDetails[course.id] || {
        label: "Explore a new skill",
        duration: "Self paced",
        level: "All levels",
        accent: "linear-gradient(135deg, #5d50d6, #9585f4)"
    };
}

function renderCourses() {
    if (!courses.length) {
        courseList.innerHTML = '<div class="loading-card">No courses are available right now. Please try again later.</div>';
        return;
    }

    courseList.innerHTML = courses.map(course => {
        const detail = getCourseDetail(course);
        return `
            <article class="course-card ${course.id === selectedCourseId ? "selected" : ""}">
                <div class="course-art" style="--course-bg: ${detail.accent}">
                    <span>${detail.label}</span>
                </div>
                <div class="course-body">
                    <h3>${course.title}</h3>
                    <p>${course.description}</p>
                    <div class="course-meta">
                        <span>◷ ${detail.duration}</span>
                        <span>✦ ${detail.level}</span>
                    </div>
                </div>
                <div class="course-footer">
                    <div class="price">${formatRupees(course.amountInPaise)}</div>
                    <button type="button" data-course-id="${course.id}">
                        ${course.id === selectedCourseId ? "Selected ✓" : "Enroll now →"}
                    </button>
                </div>
            </article>
        `;
    }).join("");
}

function getStudentDetails() {
    if (!studentForm.reportValidity()) {
        return null;
    }

    return {
        studentName: document.querySelector("#studentName").value.trim(),
        email: document.querySelector("#email").value.trim()
    };
}

function updateSummary() {
    const selectedCourse = courses.find(course => course.id === selectedCourseId);
    const studentName = document.querySelector("#studentName").value.trim();
    const email = document.querySelector("#email").value.trim();

    summaryStudent.textContent = studentName || "Not added";
    summaryEmail.textContent = email || "Not added";

    if (!selectedCourse) {
        summaryTitle.textContent = "No course selected";
        summaryDescription.textContent = "Select a course to see your order details.";
        summaryPrice.textContent = "₹0";
        return;
    }

    summaryTitle.textContent = selectedCourse.title;
    summaryDescription.textContent = selectedCourse.description;
    summaryPrice.textContent = formatRupees(selectedCourse.amountInPaise);
}

async function createOrder(courseId, student) {
    return fetchJson(`${API_BASE_URL}/payments/orders`, {
        method: "POST",
        body: JSON.stringify({ ...student, courseId })
    });
}

async function verifyPayment(order, response) {
    return fetchJson(`${API_BASE_URL}/payments/verify`, {
        method: "POST",
        body: JSON.stringify({
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
            courseId: order.courseId,
            studentName: order.studentName,
            email: order.email
        })
    });
}

async function startPayment(courseId, button) {
    selectedCourseId = courseId;
    renderCourses();
    updateSummary();

    const activeButton = courseList.querySelector(`button[data-course-id="${courseId}"]`) || button;
    const student = getStudentDetails();

    if (!student) {
        document.querySelector("#studentName").focus();
        return;
    }

    activeButton.disabled = true;
    activeButton.textContent = "Please wait...";
    setStatus("Creating your secure Razorpay order...");

    try {
        const order = await createOrder(courseId, student);
        const options = {
            key: razorpayKeyId || order.keyId,
            amount: order.amountInPaise,
            currency: order.currency,
            name: "SkillSpring",
            description: order.courseTitle,
            order_id: order.orderId,
            prefill: {
                name: order.studentName,
                email: order.email
            },
            theme: { color: "#7657e8" },
            handler: async function (paymentResponse) {
                try {
                    setStatus("Payment received. Verifying securely...");
                    await verifyPayment(order, paymentResponse);
                    setStatus("Payment verified! Your enrollment confirmation is being processed.", "success");
                } catch (error) {
                    setStatus(`Payment verification issue: ${error.message}. Please contact support with your payment ID.`, "error");
                }
            },
            modal: {
                ondismiss: function () {
                    setStatus("Checkout closed. You can try again whenever you're ready.");
                }
            }
        };

        const razorpay = new Razorpay(options);
        razorpay.open();
    } catch (error) {
        setStatus(error.message || "Unable to start payment. Please try again.", "error");
    } finally {
        activeButton.disabled = false;
        activeButton.textContent = "Enroll now →";
    }
}

courseList.addEventListener("click", event => {
    const button = event.target.closest("button[data-course-id]");
    if (!button) return;
    startPayment(button.dataset.courseId, button);
});

studentForm.addEventListener("input", updateSummary);

async function init() {
    try {
        setStatus("Loading available courses...");
        const [config, courseData] = await Promise.all([
            fetchJson(`${API_BASE_URL}/config`),
            fetchJson(`${API_BASE_URL}/courses`)
        ]);

        razorpayKeyId = config.razorpayKeyId;
        courses = courseData;
        selectedCourseId = courses[0]?.id || "";
        renderCourses();
        updateSummary();
        setStatus("You're all set. Choose a course to continue.");
    } catch (error) {
        setStatus(error.message || "Unable to load courses. Please refresh the page.", "error");
        courseList.innerHTML = '<div class="loading-card">We could not load courses right now. Please refresh the page in a moment.</div>';
    }
}

init();
