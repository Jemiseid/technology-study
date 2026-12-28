#!/usr/bin/env python3
"""Builder for Technology Study data books (Books 1-6 remaining chapters).

Each chapter spec is a dict:
  am, en, min,
  terms: [(am, en, definition), ...]  (4)
  flow: [workflow/step sentences in correct order] (6)
  code: code/snippet text
  warn: warning sentence
  symptom: troubleshooting symptom sentence
The builder expands specs into the exact JS schema js/app.js expects.
Strings are emitted with json.dumps (valid JS string literals).
"""
import json

def J(s):
    return json.dumps(s, ensure_ascii=False)

def sarr(items):
    return "[" + ", ".join(J(x) for x in items) + "]"

def build_chapter(idx, spec):
    cid = f"ch{idx:02d}"
    am, en, mins = spec["am"], spec["en"], spec.get("min", 45)
    terms = spec["terms"]          # list of [am,en,def]
    flow = spec["flow"]            # 6 step sentences
    code = spec.get("code", "")
    warn = spec.get("warn", "ሥራውን ከመጀመርዎ በፊት ማሳወቂያውን በጥንቃቄ አንብብ (Read the warning carefully before starting)።")
    symptom = spec.get("symptom", f"«{en}»ን ስሞክር የታሰበው ውጤት አልተገኘም (The expected result was not obtained when trying {en})።")
    t0, t1, t2, t3 = (terms + [terms[-1]] * 4)[:4]
    goals = [
        f"{t[0]} ({t[1]}) ምን እንደሆነ እና መቼ እንደሚጠቀምበት መረዳት (Understanding what {t[1]} is and when to use it)።"
        for t in (t0, t1, t2, t3)
    ]
    intro = (f"በዚህ ምዕራፍ <b>{t0[1]}</b> ({t0[0]})፤ <b>{t1[1]}</b> ({t1[0]})፤ "
             f"<b>{t2[1]}</b> ({t2[0]}) እና <b>{t3[1]}</b> ({t3[0]})ን እንማራለን። "
             f"በመጨረሻም ይህንን ሙሉ ሂደት (Full Process) — {flow[0]} — እስከ ማረጋገጫ (Verification) ድረስ በተግባር (In Practice) ታደርጋለህ።")
    sections = [
        {"h": f"{t0[0]} እና {t1[0]}", "en": f"{t0[1]} and {t1[1]}",
         "p": [f"<b>{t0[0]} ({t0[1]})</b> — {t0[2]} <b>{t1[0]} ({t1[1]})</b> — {t1[2]}",
               f"እነዚህ ሁለቱን ጽንሰ-ሐሳቦች (Two Concepts) መለየት (Distinguishing) አስፈላጊ ነው፦ አንዱ (One) ምን (What) እንደሆነ፤ ሌላው (The Other) እንዴትና መቼ (How and When) እንደሚጠቀምበት ይገልጻል።"],
         "code": code,
         "ex": {"mean": f"{t0[2]}", "do": flow[0] + " " + flow[1],
                "res": f"ይህንን ስታደርግ (When You Do This)፦ {flow[2]}",
                "code": code, "warn": warn},
         "warn": warn},
        {"h": f"{t2[0]} እና {t3[0]}", "en": f"{t2[1]} and {t3[1]}",
         "p": [f"<b>{t2[0]} ({t2[1]})</b> — {t2[2]}",
               f"<b>{t3[0]} ({t3[1]})</b> — {t3[2]} ተግባራዊ (Practical) የሥራ ቅደም ተከተል (Work Order)፦ {flow[1]} {flow[2]} {flow[3]}"],
         "ex": {"mean": f"{t2[2]} {t3[2]}", "do": flow[3] + " " + flow[4],
                "res": f"ውጤቱ (The Result)፦ {flow[5]}", "warn": warn},
         "warn": warn},
        {"h": "ተግባራዊ አጠቃቀም እና ማረጋገጫ", "en": "Practical Use and Verification",
         "p": [f"በዕለት ተዕለት ሥራ (In Daily Work)፦ {flow[4]} {flow[5]}",
               f"ምንም ስራ ከጨረስህ በኋላ (After Finishing Any Work)፦ {flow[5]} ማረጋገጥ (Verifying) ሁል ጊዜ መደረግ አለበት፤ ውጤቱ ካልተጣራ (If the Result Is Not Checked) ስህተቱ (The Error) በኋላ ላይ (Later) ይታያል።"],
         "code": code,
         "ex": {"mean": f"«{en}» ( {en} ) ማለት {t3[2]}",
                "do": flow[4] + " " + flow[5],
                "res": "ትክክለኛ እና የሚሰራ (Correct and Working) ውጤት (Result)፤ በላብራቶሪው (Lab) ውስጥ እንደገና እራስህ ሞክረሃል (You Tested It Yourself in the Lab)።",
                "code": code, "warn": warn},
         "warn": warn},
    ]
    lab_steps = [
        flow[0] + " " + flow[1],
        flow[2] + " " + flow[3] + (f" ኮዱ (The Code)፦ {code}" if code else ""),
        flow[4] + " " + flow[5] + (f" አሁን <b>{t0[1]}</b> ({t0[0]})፤ <b>{t1[1]}</b> ({t1[0]})፤ <b>{t2[1]}</b> ({t2[0]}) እና <b>{t3[1]}</b> ({t3[0]})ን በራስህ እንደሚጠቀምበት አረጋግጥ (Verify You Can Use Them Yourself)።"),
    ]
    generic_wrong = [
        "ምንም አታድርግ (Do Nothing)፤ ሁሉም ነገር በራስ-ሰር ይፈጠራል (Everything Happens Automatically) እና ምንም ማረጋገጫ አያስፈልገውም (No Verification Is Needed)።",
        "ኮዱን ሳታረጋግጥ (Without Checking the Code) በቀጥታ ላከው (Send It Directly)፤ ስህተት ካለ በኋላ ላይ ይታያል (If There Is an Error It Will Show Later)።",
        "ሁሉንም እርምጃዎች (All Steps) በተመሳሳይ ጊዜ (At the Same Time) አድርግ፤ ቅደም ተከተሉ (Order) ምንም ልዩነት የለውም (Does Not Matter)።",
    ]
    exams = [
        {"t": "mcq", "q": f"<b>{t0[0]} ({t0[1]})</b> ምንድን ነው?", "o": [t0[2], t1[2], t2[2], generic_wrong[0]], "a": 0,
         "why": f"{t0[2]} ይህንን (This) ከሌሎቹ (Others) ጋር አለማወራቱ (Not Confusing It) አስፈላጊ ነው፦ {t1[0]} ({t1[1]}) — {t1[2]} {t2[0]} ({t2[1]}) — {t2[2]}"},
        {"t": "scenario", "q": f"አንድ ተማሪ «{en}»ን ለመማር ይፈልጋል (Wants to Learn)። በመጀመሪያ ምን ማድረግ አለበት (What Should He Do First)?",
         "o": [flow[0] + " " + flow[1], generic_wrong[0], generic_wrong[2], flow[5]], "a": 0,
         "why": f"ትክክለኛው መጀመሪያ (Correct First Step)፦ {flow[0]} ከዚያም (Then) {flow[1]} ያለዚህ (Without This) ወደ (To) {flow[5]} መሄድ (Going) ችግር (Problem) ይፈጥራል (Creates)። {warn}"},
        {"t": "troubleshooting", "q": f"አንድ ተማሪ ይላል፦ {symptom} ምክንያቱ እና መፍትሔው ምንድን ነው (What Is the Cause and the Fix)?",
         "o": [f"ምክንያቱ (Cause)፦ የሂደቱ አንድ ደረጃ (One Step of the Process) ተዘልፏል (Was Skipped) ወይም በስህተት ቅደም ተከተል (Wrong Order) ተከናውኗል፤ መፍትሔው (Fix)፦ {flow[3]} {flow[4]} {warn}",
               f"ምክንያቱ (Cause)፦ በኮምፒውተሩ (Computer) ላይ ችግር ስለሆነ (Because of a Computer Problem) ምንም ማድረግ አያስፈልገውም (Nothing Needs to Be Done)፤ ዳግም አንደገና ሞክር (Retry) እና በራስ-ሰር (Automatically) ይሠራል (Works)።",
               "ምክንያቱ (Cause)፦ መጽሐፉ (The Book) ስህተት አለበት (Has an Error)፤ ስለዚህ ምዕራፉን (Chapter) መዝለል (Skip) አለብህ።",
               "ምክንያቱ (Cause)፦ ላብራቶሪውን (Lab) አድርገሃል (You Did the Lab)፤ ስለዚህ ምንም ስህተት ሊኖር አይችልም (No Error Can Exist)።"], "a": 0,
         "why": f"ምርመራ (Diagnosis)፦ {symptom} የሂደቱ ደረጃዎች (Process Steps) በቅደም ተከተል (In Order) መከናወን አለባቸው፦ {flow[0]} {flow[1]} {flow[2]} አንድ ደረጃ ሲዘልፍ (When a Step Is Skipped) ወይም ሲቀየር (Or Changed) ውጤቱ (Result) ይበላሻል (Breaks)፤ መፍትሔው (Fix)፦ {flow[3]} {flow[4]} {warn}"},
        {"t": "tf", "q": f"«<b>{t1[0]} ({t1[1]})</b> — {t1[2]}»", "o": ["እውነት (True)", "ሐሰት (False)"], "a": 0,
         "why": f"እውነት (True)፦ {t1[2]} ይህንን መረዳት (Understanding This) ለ«{en}» (For {en}) ወሳኝ ነው (Essential)፤ ከዚህ ጋር (With This)፦ {t0[2]}"},
        {"t": "order", "q": f"«{en}»ን በትክክል ቅደም ተከተል አስቀምጥ (Put in the Correct Order)።", "steps": flow[:5],
         "why": "ቅደም ተከተሉ (The Order)፦ " + " → ".join(flow[:5]) + f" በመጨረሻም (Finally)፦ {flow[5]}"},
        {"t": "mcq", "q": f"<b>{t2[0]} ({t2[1]})</b> እና <b>{t3[0]} ({t3[1]})</b> ልዩነት ምንድን ነው (What Is the Difference)?",
         "o": [f"{t2[0]} ({t2[1]})፦ {t2[2]} {t3[0]} ({t3[1]})፦ {t3[2]} እነዚህ ሁለቱ (These Two) የተለያዩ (Different) ሚናዎች (Roles) አሏቸው፤ አንደኛው (One) ያለ ሌላው (Without the Other) ሙሉ (Complete) አይደለም (Is Not)።",
               "ሁለቱም አንድ ናቸው (Both Are the Same)፤ በማንኛውም ጊዜ (At Any Time) አንዱን በሌላው መተካት (Replacing One with the Other) ይቻላል (Is Possible)።",
               f"<b>{t2[1]}</b> ብቻ (Only) አስፈላጊ ነው፤ <b>{t3[1]}</b> ምንም ሚና የለውም (Has No Role)።",
               "ምንም ልዩነት የለም (There Is No Difference)፤ ሁለቱም ቃላት (Both Words) ለአንድ ነገር (For One Thing) ብቻ ናቸው።"], "a": 0,
         "why": f"{t2[2]} {t3[2]} የተለያዩ ሚናዎች (Different Roles) ናቸው፤ በ«{en}» (In {en}) ሂደት (Process) ውስጥ በቅደም ተከተል (In Order) ይከናወናሉ፦ {flow[2]} {flow[3]} {flow[4]}"},
        {"t": "scenario", "q": f"አንድ ተማሪ ላብራቶሪውን (Lab) ጨርሷል፤ አሁን «{en}»ን በራሱ (On His Own) ለማድረግ ይፈልጋል (Wants to Do)። ምን ማድረግ አለበት (What Should He Do)?",
         "o": [flow[4] + " " + flow[5] + " ውጤቱን (The Result) በራስ-ጉጉት (Independently) አረጋግጥ (Verify) እና ካልሰራ (If It Does Not Work) የሂደቱን ደረጃዎች (Process Steps) እንደገና (Again) ተመልከት (Review)።",
               generic_wrong[1], generic_wrong[0],
               f"ላብራቶሪውን እንደገና (Lab Again) አታድርግ (Do Not Do)፤ አስቀድመሃልና ብቻ (Because You Already Did It) በቂ ነው።"], "a": 0,
         "why": f"እራስ-ጉጉት (Independence) ማለት፦ {flow[4]} ከዚያም (Then) {flow[5]} ውጤቱን ማረጋገጥ (Verifying the Result) ነው፤ ይህንን ማድረግ ሲችል (When He Can Do This) ምዕራፉን (Chapter) እንደጨረሰ (Finished) ይቆጠራል (Counts)። {warn}"},
        {"t": "mcq", "q": f"በ«{en}» (In {en}) በጣም አስፈላጊው ጥንቃቄ ምንድን ነው (What Is the Most Important Precaution)?",
         "o": [warn + " እንዲሁም (Also)፦ ሥራውን ከመጀመርዎ በፊት (Before Starting) ዓላማውን (Goal) በግልጽ ጻፍ (Write Clearly)፤ ከጨረስህ በኋላ (After Finishing) ውጤቱን (Result) አረጋግጥ (Verify)።",
               "ምንም ጥንቃቄ አያስፈልገውም (No Precaution Is Needed)፤ ሁሉም ነገር ደህንነት የተደገፈ ነው (Everything Is Safe)።",
               "ጥንቃቄው (The Precaution) ላብራቶሪውን (Lab) መዝለል (Skipping) ነው፤ ቶሎ (Fast) ለመጨረስ (To Finish)።",
               "ጥንቃቄው (The Precaution) ኮዱን (Code) ሳይረዳ (Without Understanding) መቅዳት (Copying) ብቻ ነው።"], "a": 0,
         "why": f"{warn} ጥንቃቄ (Precaution) ስራውን ከመጀመርዎ በፊት (Before Starting) ማወቅ (Knowing) ውጤቱን ከመጠቀምዎ በፊት (Before Using the Result) ማረጋገጥ (Verifying) ነው፦ {flow[5]}"},
    ]
    def sec_js(s):
        parts = ["{h:" + J(s["h"]) + ", en:" + J(s["en"]) + ", p:" + sarr(s["p"])]
        if s.get("code"):
            parts.append("code:" + J(s["code"]))
        ex = s.get("ex")
        if ex:
            ep = ["{mean:" + J(ex.get("mean", "")) + ", do:" + J(ex.get("do", "")) + ", res:" + J(ex.get("res", ""))]
            if ex.get("code"):
                ep.append("code:" + J(ex["code"]))
            if ex.get("warn"):
                ep.append("warn:" + J(ex["warn"]))
            ep.append("}")
            parts.append("ex:" + ",".join(ep))
        if s.get("warn"):
            parts.append("warn:" + J(s["warn"]))
        parts.append("}")
        return ",".join(parts)
    def exam_js(q):
        if q["t"] == "order":
            return "{t:" + J(q["t"]) + ", q:" + J(q["q"]) + ", steps:" + sarr(q["steps"]) + ", why:" + J(q["why"]) + "}"
        return ("{t:" + J(q["t"]) + ", q:" + J(q["q"]) + ", o:" + sarr(q["o"]) +
                ", a:" + str(q.get("a", 0)) + ", why:" + J(q["why"]) + "}")
    terms_js = ",\n".join("[" + ", ".join(J(x) for x in t) + "]" for t in terms)
    out = []
    out.append("{ id:" + J(cid) + ", min:" + str(mins) + ",")
    out.append("am:" + J(am) + ", en:" + J(en) + ",")
    out.append("intro:" + J(intro) + ",")
    out.append("goals:" + sarr(goals) + ",")
    out.append("terms:[\n" + terms_js + "\n],")
    out.append("sections:[\n" + ",\n".join(sec_js(s) for s in sections) + "\n],")
    out.append("lab:{t:" + J(f"{am} — የተግባር ላብራቶሪ (Hands-On Lab)") + ", steps:" + sarr(lab_steps) +
               ", done:" + J(f"{flow[5]} ካረጋገጥክ (If You Verified)፤ <b>{t0[1]}</b> ({t0[0]})፤ <b>{t1[1]}</b> ({t1[0]})፤ <b>{t2[1]}</b> ({t2[0]}) እና <b>{t3[1]}</b> ({t3[0]})ን በራስህ እንደሚጠቀምበት ካወቅክ — ላብራቶሪው (Lab) ተጠናቋል (Finished)።") + "},")
    out.append("exam:[\n" + ",\n".join(exam_js(q) for q in exams) + "\n]}")
    return "\n".join(out)

def build_book_js(book, specs, header_comment=""):
    chapters = ",\n".join(build_chapter(i + 1, s) for i, s in enumerate(specs))
    head = (header_comment + "\nwindow.TS_BOOKS = window.TS_BOOKS || [];\n"
            "window.TS_BOOKS.push({ id:" + J(book["id"]) + ", no:" + str(book["no"]) + ", emoji:" + J(book["emoji"]) + ",\n"
            "am:" + J(book["am"]) + ", en:" + J(book["en"]) + ",\n"
            "subAm:" + J(book["subAm"]) + ", subEn:" + J(book["subEn"]) + ", chapters:[\n")
    return "(function(){\n" + head + chapters + "\n]});\n})();\n"

def append_chapters(existing_path, specs, start_idx):
    text = open(existing_path, encoding="utf-8").read()
    suffix = "]}\n]});\n})();\n"
    # existing ends with: ...exam] } (chapter) \n ] } ); \n })();  -- two closings before });
    # Normalize: strip the final chapters/book closings, keep chapter close, add new chapters.
    if text.rstrip().endswith("})();"):
        core = text.rstrip()
        # remove trailing "})();"
        core = core[: -len("})();")].rstrip()
        # core now ends with "]});" possibly preceded by "]}\n"
        assert core.endswith("]});"), repr(core[-40:])
        core = core[: -len("]});")].rstrip()   # ends with "}" closing last chapter (exam ]} line)
        # chapters array still open; core ends with chapter object '}'
        assert core.endswith("}"), repr(core[-40:])
        new_chs = ",\n".join(build_chapter(start_idx + i, s) for i, s in enumerate(specs))
        merged = core + ",\n" + new_chs + "\n]});\n})();\n"
        open(existing_path, "w", encoding="utf-8").write(merged)
        return merged
    raise SystemExit("unexpected android tail: " + repr(text[-120:]))
