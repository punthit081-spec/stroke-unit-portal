"""เขตเลี้ยงโดยประมาณของผิวสมองใหญ่ (แต่ละคนต่างกันได้) x เป็นบวกทั้งสองซีก"""
import numpy as np
from cortex import noise

ACA, MCA, PCA = 1, 2, 3


def cortical(v):
    x, y, z = v.T
    w = noise(v, 30, 5) * 3
    # PCA: หลังร่อง parieto-occipital ด้านใน ขั้วท้ายทอย และใต้กลีบขมับ
    back = -(y + 60) - .55 * (z - 12) * (z > 12)                       # บวก = อยู่หลังร่อง
    medial_post = np.minimum(back, 24 - x)
    pole = np.minimum(-(y + 88), 30 - x) + 4
    under = np.minimum(np.minimum(-14 - z - .22 * np.maximum(-y - 30, 0) + .35 * np.maximum(-y - 45, 0), 49 - x), -(y + 2))
    pca = np.maximum(np.maximum(medial_post, pole), under) + w
    # ACA: ด้านใน และแถบบนของผิวด้านนอก ถึงกลีบหน้าส่วนใน
    strip = 17 + .10 * np.clip(y, -40, 60) - .25 * np.maximum(40 - z, 0) * (y < 30)
    aca = np.where(z > -14, np.maximum(strip, 9) - x, 13 - x) + w
    out = np.full(len(v), MCA)
    out[aca > 0] = ACA
    out[pca > 0] = PCA
    out[(z < -8) & (y < 24) & (aca > 0) & (x > 8)] = MCA
    return out
