# -*- coding: utf-8 -*-
"""장면별 음성 합성: Typecast 음성(out_adult/*.mp3) → 장면마다 wav 한 개 + timing.js(문장 시작 · 끝 시각).
사용: python build_audio.py <음성폴더(out_adult)> <출력폴더>
"""
import os, sys, csv, wave, json, subprocess

TTS, OUT = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
TEXT = {}
for _c in ('promo_lines_adult_v1.csv', 'promo_lines_adult_v2.csv', 'promo_lines_adult_v2_12.csv', 'promo_lines_adult_v2_13.csv', 'promo_lines_adult_v2_14.csv', 'promo_lines_adult_v2_15.csv', 'promo_lines_adult_v2_16.csv', 'promo_lines_adult_v2_acts.csv', 'promo_lines_adult_v2_17.csv', 'promo_lines_adult_v2_18.csv', 'promo_lines_adult_v2_19.csv', 'promo_lines_adult_v2_20.csv', 'promo_lines_adult_v2_21.csv', 'promo_lines_adult_v2_22.csv', 'promo_lines_adult_v2_23.csv', 'promo_lines_adult_v2_24.csv', 'promo_lines_adult_v2_25.csv', 'promo_lines_adult_v2_26.csv', 'promo_lines_adult_v2_27.csv', 'promo_lines_adult_v2_28.csv', 'promo_lines_adult_v2_29.csv', 'promo_lines_adult_v2_30.csv', 'promo_lines_adult_v2_32.csv', 'promo_lines_adult_v2_33.csv', 'promo_lines_adult_v2_01.csv', 'promo_lines_adult_v2_02.csv', 'promo_lines_adult_v2_03.csv', 'promo_lines_adult_v2_04.csv', 'promo_lines_adult_v2_05.csv', 'promo_lines_adult_v2_06.csv', 'promo_lines_adult_v2_07.csv', 'promo_lines_adult_v2_08.csv', 'promo_lines_adult_v2_09.csv', 'promo_lines_adult_v2_10.csv', 'promo_lines_adult_v2_11.csv'):
    TEXT.update({r['file'][:-4]: r['text'] for r in csv.DictReader(open(os.path.join(HERE, '..', 'tts', _c), encoding='utf-8-sig'))})
GAP = 0.35
# 장면: (이름, 음성 ID, 앞 여백, 뒤 여백, 문장 뒤 쉼(초))
SCENES = [
    ('s00_intro', [], 0.0, 4.0, {}),
    ('s01_greet', ['g01', 'g02', 'g03', 'g04', 'g05', 'g06'], 1.0, 1.0, {}),
    ('s02_hook', ['h01', 'h02'], 0.6, 1.2, {'h01': 3.4}),
    ('s03_p1', ['m00_1', 'm00_2'], 0.6, 1.0, {}),
    ('s04_fore', ['a01', 'a02'], 0.6, 1.0, {}),
    ('s05_emp', ['c01', 'c02', 'c03'], 0.6, 1.2, {}),
    # 2차: P2 ~ 엔딩 (장면 단위)
    ('n01_p2', ['m01_1', 'm01_2'], 0.6, 1.0, {}),
    ('n02_p3', ['m02_1', 'm02_2'], 0.6, 1.0, {}),
    ('n03_p4', ['m03_1', 'm03_2'], 0.6, 1.0, {}),
    ('n04_t', ['m04_1'], 0.6, 1.0, {}),
    ('n05_s3', ['m05_1', 'm05_2'], 0.6, 1.0, {}),
    ('n06_s4', ['m06_1', 'm06_2', 'm06_3'], 0.6, 1.0, {}),
    ('n07_s5', ['m07_0', 'm07_1', 'm07_2', 'm07_4', 'm07_5', 'm07_6', 'm07_7', 'm07_8', 'm07_9', 'm07_3'], 0.6, 1.0, {}),
    ('n08_s6', ['m08_0', 'm08_1', 'm08_2'], 0.6, 1.0, {}),
    ('n09_s7', ['m09_0', 'm09_1', 'm09_2', 'm09_3'], 0.6, 1.0, {}),
    ('n10_s8', ['m10_0', 'm10_1', 'm10_2'], 0.6, 1.0, {}),
    ('n11_b0', ['b01', 'b02'], 0.6, 1.0, {}),
    ('n12_crisis', ['k01', 'k02', 'k03', 'k04', 'k05'], 0.6, 1.0, {}),
    ('n13_family', ['s01', 's02', 's02b'], 0.6, 1.0, {}),
    ('n14_friend', ['s03', 's04'], 0.6, 1.0, {}),
    ('n15_note', ['s05', 's06'], 0.6, 1.0, {}),
    ('n16_cheer', ['x01', 'x02', 'x03'], 0.6, 1.0, {}),
    ('n17_send', ['y01', 'y02'], 0.6, 1.0, {}),
    ('n18_pause', ['z01'], 0.8, 2.4, {}),
    ('n19_arrive', ['f01', 'f02', 'f03'], 0.6, 1.0, {}),
    ('n20_wake', ['w01'], 0.6, 1.4, {}),
    ('n21_reply', ['r01', 'r02'], 0.6, 1.0, {}),
    ('n22_ripple', ['p01', 'p02'], 0.6, 1.0, {}),
    ('n23_gen', ['q01', 'q02'], 0.6, 1.0, {}),
    ('n24_s9', ['m11_1', 'm11_2', 'm11_3'], 0.6, 1.0, {}),
    ('n25_s10', ['m12_1', 'm12_2', 'm12_3', 'm12_4', 'm12_5'], 0.6, 1.0, {}),
    ('n26_end', ['m13_1', 'm13_2', 'm13_3', 'm13_4', 'm13_5'], 0.6, 0.8, {}),
    ('n26_end_v1', ['m13_1', 'm13_2', 'm13_3', 'm13_4', 'm13_5'], 0.6, 0.8, {}),
    ('n26_end_v2', ['m13_1', 'm13_2', 'm13_3', 'm13_4', 'm13_5'], 0.6, 0.8, {}),
    ('n26_end_v3', ['m13_1', 'm13_2', 'm13_3', 'm13_4', 'm13_5'], 0.6, 0.8, {}),
    ('n27_endmsg', ['e01', 'e02'], 0.6, 1.0, {}),
    ('n28_cta', ['m13_6'], 0.6, 1.2, {}),
    ('n29_act', ['i01', 'i02'], 0.6, 1.2, {}),
    ('n30_next', ['n01'], 0.6, 2.2, {}),
    # 2차 시네마틱(색감 B): 음성이 다 있을 때만 만든다
    ('c1_empathy', ['v1_1', 'v1_2', 'v1_3'], 1.2, 1.6, {'v1_1': .9, 'v1_2': .8}),
    ('c2_find', ['v2_1', 'v2_2', 'v2_3'], 1.0, 1.8, {'v2_1': .9, 'v2_2': .8}),
    ('c3_connect', ['v3_1', 'v3_2', 'v3_3'], 1.0, 1.8, {'v3_1': .8, 'v3_2': .8}),
    ('c12_mission', ['w12_01', 'w12_02', 'w12_03', 'w12_04', 'w12_05', 'w12_06', 'w12_07', 'w12_08', 'w12_09', 'w12_10', 'w12_11'], 1.0, 1.8, {'w12_01': .8, 'w12_03': .9, 'w12_05': .8, 'w12_07': .8, 'w12_08': .7, 'w12_09': .9, 'w12_10': .9}),
    ('c13_reading', ['w13_01', 'w13_02', 'w13_03', 'w13_04', 'w13_05', 'w13_06', 'w13_07'], 1.0, 1.8, {'w13_01': .8, 'w13_02': .9, 'w13_03': .8, 'w13_04': .8, 'w13_05': .8, 'w13_06': .9}),
    ('c14_copy', ['w14_01', 'w14_02', 'w14_03', 'w14_04', 'w14_05', 'w14_06'], 1.0, 1.8, {'w14_01': .8, 'w14_02': .9, 'w14_03': .8, 'w14_04': .8, 'w14_05': .9}),
    ('c15_prayer', ['w15_01', 'w15_02', 'w15_03', 'w15_04', 'w15_05', 'w15_06', 'w15_07'], 1.0, 1.8, {'w15_01': .8, 'w15_02': .9, 'w15_03': .8, 'w15_04': .8, 'w15_05': .8, 'w15_06': .9}),
    ('c_act1', ['act_1'], 1.0, 1.6, {}), ('c_act2', ['act_2'], 1.0, 1.6, {}), ('c_act3', ['act_3'], 1.0, 1.6, {}), ('c_act4', ['act_4'], 1.0, 1.6, {}),
    ('c16_together', ['w16_01', 'w16_02', 'w16_03'], 1.0, 2.0, {'w16_01': .7, 'w16_02': 1.0}),
    ('c17_pause', ['w17_01', 'w17_02', 'w17_03', 'w17_04', 'w17_05'], 1.0, 1.8, {'w17_01': .6, 'w17_02': .8, 'w17_03': .9, 'w17_04': .9}),
    ('c18_family', ['w18_01', 'w18_05', 'w18_02', 'w18_03', 'w18_04'], 1.0, 1.8, {'w18_01': .9, 'w18_05': .8, 'w18_02': .8, 'w18_03': .8}),
    ('c19_friend', ['w19_01', 'w19_02', 'w19_03', 'w19_04'], 1.0, 2.0, {'w19_01': .8, 'w19_02': .8, 'w19_03': .9}),
    ('c20_note', ['w20_01', 'w20_02', 'w20_03', 'w20_04'], 1.0, 1.8, {'w20_01': .8, 'w20_02': .8, 'w20_03': .8}),
    ('c21_cheerword', ['w21_01', 'w21_02', 'w21_03', 'w21_04', 'w21_05'], 2.6, 1.8, {'w21_01': .8, 'w21_02': .6, 'w21_03': .6, 'w21_04': .8}),
    ('c22_courage', ['w22_01', 'w22_02', 'w22_03'], 1.0, 2.8, {'w22_01': 1.0, 'w22_02': 1.0}),
    ('c23_question', ['w23_01', 'w23_02'], 1.2, 2.4, {'w23_01': 2.0}),
    ('c24_arrive', ['w24_01', 'w24_02', 'w24_03'], 1.0, 2.4, {'w24_01': .8, 'w24_02': 1.0}),
    ('c25_wake', ['w25_01', 'w25_02'], 1.0, 2.6, {'w25_01': 1.0}),
    ('c26_reply', ['w26_01', 'w26_02', 'w26_03'], 2.4, 2.0, {'w26_01': .9, 'w26_02': .8}),
    ('c27_ripple', ['w27_01', 'w27_02', 'w27_03'], 1.0, 2.6, {'w27_01': .8, 'w27_02': 1.0}),
    ('c28_gen', ['w28_01', 'w28_02'], 1.0, 2.4, {'w28_01': .9}),
    ('c29_s9', ['w29_01', 'w29_02'], 1.0, 2.6, {'w29_01': .9}),
    ('c30_steps', ['w30_01', 'm12_2', 'm12_3', 'm12_4', 'w30_05'], 1.0, 2.6, {'w30_01': .8, 'm12_2': .6, 'm12_3': .6, 'm12_4': .6}),
    ('c31_end', ['m13_1', 'm13_4'], 1.0, 3.0, {'m13_1': .8}),
    ('c32_msg', ['w32_01', 'e02'], 1.0, 2.6, {'w32_01': .8}),
    ('c33_cta', ['w33_01'], 1.0, 2.4, {}),
    ('c34_act', ['i01', 'i02'], 1.0, 3.0, {'i01': .8}),
    ('c02_hook', ['h01', 'w02_02'], 1.0, 2.6, {'h01': .8}),
    ('c03_why', ['w03_01', 'w03_02'], 1.0, 2.6, {'w03_01': .8}),
    ('c04_secret', ['w04_01', 'w04_02'], 1.0, 2.6, {'w04_01': .8}),
    ('c05_empathy', ['w05_01', 'w05_02'], 1.0, 2.6, {'w05_01': .8}),
    ('c06_word', ['w06_01', 'w06_02'], 1.0, 2.6, {'w06_01': .8}),
    ('c07_team', ['w07_01', 'w07_02'], 1.0, 2.6, {'w07_01': .8}),
    ('c08_challenge', ['w08_01', 'w08_02'], 1.0, 2.6, {'w08_01': .8}),
    ('c09_bind', ['w09_01'], 1.0, 2.6, {'w09_01': .8}),
    ('c10_slogan', ['w10_01', 'w10_02'], 1.0, 2.8, {'w10_01': .8}),
    ('c11_four', ['w11_01'], 1.0, 2.8, {'w11_01': .8}),
    ('c0910a', ['w09_01', 'w10_01', 'w10_02'], 1.0, 2.8, {'w09_01': .9, 'w10_01': .5}),
    ('c0910b', ['w09_01', 'w10_01', 'w10_02'], 1.0, 2.8, {'w09_01': .9, 'w10_01': .5}),
    ('c11xa', ['w11_01', 'act_2'], 1.0, 2.8, {'w11_01': .8}),
    ('c11xb', ['w11_01', 'act_2'], 1.0, 2.8, {'w11_01': .8}),
    ('c11y', ['act_2', 'w11_01'], 1.0, 2.8, {'act_2': .8}),
    ('c00_intro', [], 0.0, 4.4, {}),
    ('c35a', [], 0.0, 6.0, {}),
    ('c35b', [], 0.0, 6.0, {}),
    ('c35c', [], 0.0, 6.0, {}),
    ('c01_greet', ['g01', 'w01_02', 'g06'], 1.0, 2.8, {'g01': .8, 'w01_02': .8}),
    ('c4_end', ['v4_1', 'v4_2', 'v4_3'], 1.2, 3.0, {'v4_1': .7, 'v4_2': 1.0}),
]
SCENES = [x for x in SCENES if all(os.path.exists(f'{TTS}/{i}.mp3') for i in x[1])]
os.makedirs(OUT, exist_ok=True)
def rd(p):
    w = wave.open(p, 'rb'); d = w.readframes(w.getnframes()); w.close(); return d
def sil(s): return b'\x00' * (int(s * 44100) * 4)
tim = {}
for name, ids, lead, tail, gaps in SCENES:
    pcm = sil(lead); pos = lead; lines = []
    for k, i in enumerate(ids):
        wv = f'{OUT}/_{i}.wav'
        if not os.path.exists(wv):
            subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', f'{TTS}/{i}.mp3', '-ar', '44100', '-ac', '2', '-c:a', 'pcm_s16le', wv])
        d = rd(wv); dur = len(d) / (44100 * 4)
        lines.append(dict(id=i, text=TEXT[i], s=round(pos, 3), e=round(pos + dur, 3))); pcm += d; pos += dur
        g = gaps.get(i, GAP if k < len(ids) - 1 else 0); pcm += sil(g); pos += g
    pcm += sil(tail); pos += tail
    w = wave.open(f'{OUT}/{name}.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(44100); w.writeframes(pcm); w.close()
    tim[name] = dict(total=round(pos, 3), lines=lines)
open(f'{OUT}/timing.js', 'w', encoding='utf-8').write('window.TIM = ' + json.dumps(tim, ensure_ascii=False) + ';')
for n, v in tim.items(): print(n, v['total'], [(l['id'], l['s'], l['e']) for l in v['lines']])
