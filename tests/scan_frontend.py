import os
import re

button_findings = []

for root, _, files in os.walk('components'):
    for f in files:
        if f.endswith('.tsx'):
            path = os.path.join(root, f)
            with open(path, 'r', encoding='utf-8', errors='ignore') as fp:
                content = fp.read()
                
            # Find all <button ...> tags
            # We match from <button to the closing > of the opening tag
            button_tags = list(re.finditer(r'<button\b([^>]*)>', content, re.DOTALL))
            for b in button_tags:
                attrs = b.group(1)
                line_no = content[:b.start()].count('\n') + 1
                has_onclick = 'onClick' in attrs
                has_type_submit = 'type="submit"' in attrs or "type='submit'" in attrs
                has_form = 'form=' in attrs
                if not (has_onclick or has_type_submit or has_form):
                    button_findings.append((path, line_no, attrs.replace('\n', ' ')[:100]))

print(f"Botones sin onClick o type=submit: {len(button_findings)}")
for b in button_findings:
    print(f"{b[0]}:{b[1]} -> <button {b[2]}>")
