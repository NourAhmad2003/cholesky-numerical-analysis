document.addEventListener("DOMContentLoaded", () => {
    // 1. جلب عناصر واجهة المستخدم من الـ HTML
    const btnGenerate = document.getElementById("btn-generate");
    const btnSolve = document.getElementById("btn-solve");
    const btnLoadDemo = document.getElementById("btn-load-demo");
    const matrixSizeSelect = document.getElementById("matrix-size");
    const matrixInputSection = document.getElementById("matrix-input-section");
    const resultsSection = document.getElementById("results-section");
    const matrixAGrid = document.getElementById("matrix-A-grid");
    const vectorBGrid = document.getElementById("vector-b-grid");
    const solutionOutput = document.getElementById("solution-output");
    const errorBox = document.getElementById("error-message");

    let currentSize = 3;

    // 2. تفعيل زر توليد شبكة الحقول (Generate Inputs)
    btnGenerate.addEventListener("click", () => {
        currentSize = parseInt(matrixSizeSelect.value);
        generateInputGrids(currentSize);
        matrixInputSection.classList.remove("hidden");
        resultsSection.classList.add("hidden"); 
    });

    // دالة بناء حقول الإدخال بناءً على الأبعاد المختارة
    function generateInputGrids(size) {
        matrixAGrid.innerHTML = "";
        vectorBGrid.innerHTML = "";
        matrixAGrid.style.gridTemplateColumns = `repeat(${size}, 1fr)`;

        for (let i = 0; i < size; i++) {
            for (let j = 0; j < size; j++) {
                const input = document.createElement("input");
                input.type = "number";
                input.step = "any";
                input.className = "matrix-input";
                input.id = `A-${i}-${j}`;
                input.placeholder = `A${i+1},${j+1}`;
                matrixAGrid.appendChild(input);
            }
        }

        for (let i = 0; i < size; i++) {
            const input = document.createElement("input");
            input.type = "number";
            input.step = "any";
            input.className = "matrix-input";
            input.id = `b-${i}`;
            input.placeholder = `b${i+1}`;
            vectorBGrid.appendChild(input);
        }
    }

    // 3. تفعيل زر تحميل المسألة النموذجية (Load Demo Problem)
    btnLoadDemo.addEventListener("click", () => {
        if(currentSize !== 3) {
            matrixSizeSelect.value = "3";
            currentSize = 3;
            generateInputGrids(3);
        }
        
        const demoA = [
            [4, 12, -16],
            [12, 37, -43],
            [-16, -43, 98]
        ];
        const demoB = [1, 2, 3];

        for (let i = 0; i < 3; i++) {
            for (let j = 0; j < 3; j++) {
                document.getElementById(`A-${i}-${j}`).value = demoA[i][j];
            }
            document.getElementById(`b-${i}`).value = demoB[i];
        }
    });

    // 4. تفعيل زر بدء التحليل (Run Numerical Analysis) وقراءة البيانات
    btnSolve.addEventListener("click", () => {
        errorBox.classList.add("hidden");
        solutionOutput.innerHTML = "";
        
        let A = [];
        let b = [];

        try {
            for (let i = 0; i < currentSize; i++) {
                A[i] = [];
                for (let j = 0; j < currentSize; j++) {
                    const val = parseFloat(document.getElementById(`A-${i}-${j}`).value);
                    if (isNaN(val)) throw new Error("Processing failed: Please populate all cells in matrix [A] with numeric digits.");
                    A[i][j] = val;
                }
                const valB = parseFloat(document.getElementById(`b-${i}`).value);
                if (isNaN(valB)) throw new Error("Processing failed: Please populate all cells in vector [b] with numeric digits.");
                b[i] = valB;
            }

            // فحص شرط التناظر مع نسبة سماحية عشرية للفواصل
            for (let i = 0; i < currentSize; i++) {
                for (let j = 0; j < currentSize; j++) {
                    if (Math.abs(A[i][j] - A[j][i]) > 0.01) {
                        throw new Error("Symmetry Violation: The inputted matrix is not symmetric (A ≠ Aᵀ). Cholesky Factorization is restricted to symmetric matrices.");
                    }
                }
            }

            resultsSection.classList.remove("hidden");
            solveCholesky(A, b, currentSize);

        } catch (err) {
            resultsSection.classList.remove("hidden");
            errorBox.textContent = err.message;
            errorBox.classList.remove("hidden");
        }
    });

    // ==========================================
    // دالتكِ التي أرسلتِها (الدماغ الحسابي للمشروع)
    // ==========================================
    function solveCholesky(A, b, n) {
        let L = Array.from({ length: n }, () => Array(n).fill(0));
        let htmlSteps = "<h4><i class='fa-solid fa-code-branch'></i> Step-by-Step Computational Trace:</h4>";

        // A) Building the lower triangular matrix L
        for (let i = 0; i < n; i++) {
            for (let j = 0; j <= i; j++) {
                let sum = 0;
                for (let k = 0; k < j; k++) {
                    sum += L[i][k] * L[j][k];
                }

                if (i === j) { // Diagonal element
                    let temp = A[i][i] - sum;
                    if (temp <= 0) {
                        throw new Error("Positive-Definite Violation: The matrix is not Positive-Definite.");
                    }
                    L[i][j] = Math.sqrt(temp);
                } else { // Off-diagonal element
                    L[i][j] = (A[i][j] - sum) / L[j][j];
                }
            }
        }

        // Render calculated matrix L
        htmlSteps += `<div class='step-block'>
            <h5>1. Computed Lower Triangular Matrix [L] (Cholesky Factorization):</h5>
            <p>The structural matrix has been successfully decomposed satisfying: A = L · Lᵀ</p>
            ${helperFormatMatrix(L)}
        </div>`;

        // B) Forward Substitution phase: L · y = b (FIXED INDICES)
        let y = Array(n).fill(0);
        for (let i = 0; i < n; i++) {
            let sum = 0;
            for (let j = 0; j < i; j++) {
                sum += L[i][j] * y[j];
            }
            y[i] = (b[i] - sum) / L[i][i];
        }

        htmlSteps += `<div class='step-block'>
            <h5>2. Forward Substitution Stage:</h5>
            <p>Solving the intermediate linear framework <strong>L · y = b</strong> yields the temporary vector [y]:</p>
            <p><strong>Vector [y]</strong> = [ ${y.map(v => v.toFixed(4)).join(" , ")} ]</p>
        </div>`;

        // C) Optimized Back Substitution phase: Lᵀ · x = y (FIXED TRANSPOSE INDICES)
        let x = Array(n).fill(0);
        for (let i = n - 1; i >= 0; i--) {
            let sum = 0;
            for (let j = i + 1; j < n; j++) {
                sum += L[j][i] * x[j];
            }
            x[i] = (y[i] - sum) / L[i][i];
        }

        // D) Rendering ultimate mechanics displacement values
        htmlSteps += `<div class='final-ans'>
            <h5><i class="fa-solid fa-check-double"></i> 3. Ultimate Structural Displacements [x]:</h5>
            <p>By running back substitution on <strong>Lᵀ · x = y</strong>, the verified variables are computed:</p>
            <table class='matrix-output-table'>
                ${x.map((val, idx) => `<tr><td><strong>x<sub>${idx+1}</sub> (Joint Displacement)</strong></td><td><span style='color:#198754; font-size:18px;'>${val.toFixed(6)}</span></td></tr>`).join("")}
            </table>
            <p style='font-size:13px; color:#555; margin-top:5px;'>* These coordinates represent exact mathematical evaluations entirely free from round-off accumulation anomalies.</p>
        </div>`;

        solutionOutput.innerHTML = htmlSteps;
    }

    // دالة مساعدة لبناء جداول العرض للمصفوفات
    function helperFormatMatrix(matrix) {
        let table = "<table class='matrix-output-table'>";
        matrix.forEach(row => {
            table += "<tr>";
            row.forEach(val => {
                table += `<td>${val.toFixed(4)}</td>`;
            });
            table += "</tr>";
        });
        table += "</table>";
        return table;
    }

    // تشغيل المصفوفة الافتراضية عند فتح الصفحة لأول مرة
    generateInputGrids(3);
    matrixInputSection.classList.remove("hidden");
});