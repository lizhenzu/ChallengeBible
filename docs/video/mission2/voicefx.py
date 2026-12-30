# v7(2026-12-30): 나레이터 목소리만 더 크고 선명하게. VBOOST=1 일 때만 건다(효과음 · 배경음악 크기는 그대로).
import os
def args():
    if not os.environ.get('VBOOST'):
        return []
    return ['-af', 'highpass=f=80,equalizer=f=3000:t=q:w=1.2:g=3,'
                   'acompressor=threshold=-18dB:ratio=3:attack=5:release=100:makeup=3,'
                   'alimiter=limit=0.9:level=false']
