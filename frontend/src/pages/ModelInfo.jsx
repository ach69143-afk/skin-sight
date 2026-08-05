import Header from '../components/Header'
import SiteFooter from '../components/SiteFooter'
import confusionMatrices from '../assets/confusion_matrices.png'

export default function ModelInfo() {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Header />

      <main className="flex-1 w-full max-w-4xl mx-auto px-6 py-12">
        <h1 className="text-3xl font-bold mb-2" style={{ color: '#1f2937', letterSpacing: '-0.02em' }}>
          🔬 Model Details
        </h1>
        <p className="text-gray-500 mb-10 leading-relaxed text-base">
          Technical specifications, architecture details, and evaluation metrics for the Skin Sight research prototype. 
          Understanding these metrics is crucial for interpreting the model's predictions correctly and acknowledging its limitations.
        </p>

        {/* ── Architecture ── */}
        <section className="mb-8 bg-white rounded-xl shadow-sm border border-gray-100 border-l-4 border-l-teal-500 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex items-center gap-3">
             <span className="w-10 h-10 rounded-full bg-teal-50 border border-teal-100 flex items-center justify-center text-xl">🏗️</span>
            <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wider">
              Architecture
            </h2>
          </div>
          <div className="p-6">
            <p className="text-sm text-gray-600 mb-4 leading-relaxed">
              Skin Sight uses a multi-task learning approach, allowing a single neural network to predict both the broad risk category (benign vs. malignant) and the specific condition (one of 7 subtypes) simultaneously. This shared representation often improves generalization.
            </p>
            <ul className="list-disc pl-5 space-y-2 text-gray-700 text-sm">
              <li><strong>Backbone:</strong> ResNet-50 (ImageNet-pretrained), only layer4 fine-tuned, rest frozen to prevent overfitting on the smaller dataset.</li>
              <li>
                <strong>Heads:</strong> Two task-specific heads sharing the backbone: a <strong className="text-gray-900">binary head</strong> (benign/malignant, sigmoid activation) and a <strong className="text-gray-900">multiclass head</strong> (7-way HAM10000 subtype, softmax activation).
              </li>
              <li>
                <strong>Explainability:</strong> Achieved via <strong>Grad-CAM++</strong> on the final convolutional layer (layer4), generating heatmaps that highlight the regions driving each specific prediction.
              </li>
            </ul>
          </div>
        </section>

        {/* ── Dataset ── */}
        <section className="mb-8 bg-white rounded-xl shadow-sm border border-gray-100 border-l-4 border-l-blue-500 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex items-center gap-3">
             <span className="w-10 h-10 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-xl">📂</span>
            <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wider">
              Training Dataset
            </h2>
          </div>
          <div className="p-6">
            <p className="text-sm text-gray-600 mb-4 leading-relaxed">
              The model was trained on the benchmark HAM10000 dataset, a large collection of multi-source dermatoscopic images of common pigmented skin lesions.
            </p>
            <ul className="list-disc pl-5 space-y-2 text-gray-700 text-sm">
              <li><strong>Total Volume:</strong> 10,015 dermoscopy images, comprising 7,470 unique lesions.</li>
              <li>
                <strong>Class distribution:</strong> 
                <span className="flex flex-wrap gap-1 mt-1">
                  <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs border border-gray-200">nv: 6705</span>
                  <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs border border-gray-200">mel: 1113</span>
                  <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs border border-gray-200">bkl: 1099</span>
                  <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs border border-gray-200">bcc: 514</span>
                  <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs border border-gray-200">akiec: 327</span>
                  <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs border border-gray-200">vasc: 142</span>
                  <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs border border-gray-200">df: 115</span>
                </span>
              </li>
              <li>
                <strong>Data Splitting:</strong> Split by <code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded border border-gray-200">lesion_id</code> (not by image) into train/val/test to strictly prevent data leakage between multiple images of the same lesion. Final split: 6,987 train / 1,512 val / 1,516 test images.
              </li>
            </ul>
          </div>
        </section>

        {/* ── Evaluation Tables ── */}
        <section className="mb-8">
          {/* Binary */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 border-l-4 border-l-teal-500 overflow-hidden mb-8">
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
               <div className="flex items-center gap-3">
                 <span className="w-10 h-10 rounded-full bg-teal-50 border border-teal-100 flex items-center justify-center text-xl">⚖️</span>
                 <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wider">
                   Binary Malignancy Classification
                 </h2>
               </div>
              <span className="text-xs text-gray-500 font-medium px-2 py-1 bg-white border border-gray-200 rounded">test set, n=1,516</span>
            </div>
            
            <div className="p-6 border-b border-gray-100">
               <p className="text-sm text-gray-600 leading-relaxed mb-4">
                 The binary head determines if a lesion is likely benign or malignant. High precision means fewer false positives (unnecessary biopsies), while high recall means fewer false negatives (missed cancers). The model achieves strong overall accuracy, but note the lower precision on the malignant class, indicating some benign lesions are flagged as suspicious.
               </p>
               <div className="flex gap-3">
                  <span className="bg-teal-600 text-white px-3 py-1.5 rounded-lg text-sm font-bold shadow-sm">
                    83.64% Overall Accuracy
                  </span>
                  <span className="bg-red-50 text-red-700 border border-red-100 px-3 py-1.5 rounded-lg text-sm font-bold shadow-sm">
                    0.736 Malignant Recall
                  </span>
               </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-700">
                <thead className="bg-gray-50/50 text-gray-500 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Class</th>
                    <th className="px-6 py-3 font-semibold">Precision</th>
                    <th className="px-6 py-3 font-semibold">Recall</th>
                    <th className="px-6 py-3 font-semibold">F1-score</th>
                    <th className="px-6 py-3 font-semibold">Support</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  <tr className="hover:bg-gray-50/50">
                    <td className="px-6 py-3 font-medium text-teal-700">Benign (Non-Cancerous)</td>
                    <td className="px-6 py-3 font-mono text-xs">0.937</td>
                    <td className="px-6 py-3 font-mono text-xs">0.858</td>
                    <td className="px-6 py-3 font-mono text-xs">0.896</td>
                    <td className="px-6 py-3 font-mono text-xs text-gray-500">1243</td>
                  </tr>
                  <tr className="hover:bg-gray-50/50">
                    <td className="px-6 py-3 font-medium text-red-700">Malignant (Cancerous)</td>
                    <td className="px-6 py-3 font-mono text-xs">0.533</td>
                    <td className="px-6 py-3 font-mono text-xs">0.736</td>
                    <td className="px-6 py-3 font-mono text-xs">0.618</td>
                    <td className="px-6 py-3 font-mono text-xs text-gray-500">273</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 7-Class */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 border-l-4 border-l-purple-500 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
              <div className="flex items-center gap-3">
                 <span className="w-10 h-10 rounded-full bg-purple-50 border border-purple-100 flex items-center justify-center text-xl">🧬</span>
                 <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wider">
                   7-Class Lesion Subtype Stratification
                 </h2>
               </div>
              <span className="text-xs text-gray-500 font-medium px-2 py-1 bg-white border border-gray-200 rounded">test set, n=1,516</span>
            </div>

            <div className="p-6 border-b border-gray-100">
               <p className="text-sm text-gray-600 leading-relaxed mb-4">
                 The multiclass head predicts the specific pathological diagnosis across the 7 HAM10000 categories. Performance varies significantly by class due to severe dataset imbalance (e.g., thousands of Nevi, but only 115 Dermatofibromas).
               </p>
               <div className="flex gap-3">
                  <span className="bg-gray-800 text-white px-3 py-1.5 rounded-lg text-sm font-bold shadow-sm">
                    73.61% Overall Accuracy
                  </span>
               </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-700">
                <thead className="bg-gray-50/50 text-gray-500 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Class</th>
                    <th className="px-6 py-3 font-semibold">Precision</th>
                    <th className="px-6 py-3 font-semibold">Recall</th>
                    <th className="px-6 py-3 font-semibold">F1-score</th>
                    <th className="px-6 py-3 font-semibold">Support</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {[
                    ['akiec', '0.264', '0.549', '0.357', '51'],
                    ['bcc',   '0.390', '0.714', '0.505', '77'],
                    ['bkl',   '0.571', '0.503', '0.534', '185'],
                    ['df',    '0.538', '0.304', '0.389', '23'],
                    ['mel',   '0.490', '0.324', '0.390', '145'],
                    ['nv',    '0.909', '0.854', '0.881', '1019'],
                    ['vasc',  '0.400', '1.000', '0.571', '16'],
                  ].map(([cls, p, r, f, s]) => (
                    <tr key={cls} className="hover:bg-gray-50/50">
                      <td className="px-6 py-2 font-medium font-mono text-xs">{cls}</td>
                      <td className="px-6 py-2 font-mono text-xs">{p}</td>
                      <td className="px-6 py-2 font-mono text-xs">{r}</td>
                      <td className="px-6 py-2 font-mono text-xs">{f}</td>
                      <td className="px-6 py-2 font-mono text-xs text-gray-500">{s}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ── Confusion Matrices ── */}
        <section className="mb-8 bg-white rounded-xl shadow-sm border border-gray-100 border-l-4 border-l-orange-500 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex items-center gap-3">
             <span className="w-10 h-10 rounded-full bg-orange-50 border border-orange-100 flex items-center justify-center text-xl">📈</span>
            <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wider">
              Confusion Matrices
            </h2>
          </div>
          <div className="p-6 border-b border-gray-100">
             <p className="text-sm text-gray-600 leading-relaxed">
               Confusion matrices provide a visual representation of the model's errors. A perfect model would have a solid dark diagonal line (where actual class = predicted class). Off-diagonal cells reveal specific misclassifications (e.g., confusing Melanoma for a Nevus).
             </p>
          </div>
          <div className="p-6 bg-gray-50/30">
            <img
              src={confusionMatrices}
              alt="Binary and 7-class confusion matrices from training notebook"
              className="w-full rounded-lg border border-gray-200 shadow-sm"
            />
            <p className="text-xs text-gray-500 mt-4 text-center font-medium">
              Rows = actual class, columns = predicted class. Darker cells indicate more test-set cases.
            </p>
          </div>
        </section>

        {/* ── Honest Limitations ── */}
        <section className="mb-10">
          <div className="bg-red-50 border border-red-100 border-l-4 border-l-red-500 rounded-xl p-6 shadow-sm">
            <h3 className="text-red-800 font-bold mb-3 flex items-center gap-2">
              <span className="text-lg">⚠️</span> Honest Limitations
            </h3>
            <p className="text-red-900/90 text-sm leading-relaxed mb-3">
              No AI model is perfect, and transparency regarding failure modes is critical for clinical tools. While overall accuracy is high, there are notable limitations:
            </p>
            <ul className="list-disc pl-5 text-sm text-red-900/80 space-y-1.5">
               <li><strong>Low Melanoma Subtype Recall:</strong> Melanoma recall is the weakest at 32.4% — the model misses roughly two out of three actual melanoma cases at the exact subtype level (though most are still caught by the broader binary malignant/benign classifier).</li>
               <li><strong>Class Imbalance:</strong> This reflects class imbalance in HAM10000 (melanoma is a minority class). </li>
               <li><strong>Out-of-Distribution Data:</strong> The model may perform worse on skin tones or lesion types underrepresented in the dataset.</li>
            </ul>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
