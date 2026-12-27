# 表单校验与告警

在工作台打开「组件演练 → 表单与选择」。清空城市或把数量改为 0，表单会标出错误并拦截提交。填入 21，页面提示可能分批配送，仍可提交。点击「重置」恢复初始值。

## 收集字段并提交

```tsx
import { Button, createForm, Form, FormField, NumberInput, TextField } from "maomi-ui";

function Registration() {
  const form = createForm({ seats: 1 });
  return (
    <Form form={form} onFinish={values => console.log(values.email, values.seats)}>
      <FormField name="email" label="通知邮箱" validateTrigger="onBlur"
        rules={[
          { required: true, message: "请填写通知邮箱" },
          { type: "email", message: "邮箱格式不正确" },
        ]}>
        <TextField type="email" placeholder="name@example.com" />
      </FormField>
      <FormField name="seats" label="参加人数" rules={[
        { required: true },
        { type: "integer", min: 1, max: 50, message: "请输入 1 到 50 的整数" },
        { max: 20, warningOnly: true, message: "请提前确认大会议室是否可用" },
      ]}>
        <NumberInput />
      </FormField>
      <Button label="报名" loading={form.submitting()} onPress={form.submit} />
      <Button label="重置" onPress={() => form.resetFields()} />
    </Form>
  );
}
```

每个 `FormField` 放一个输入控件。也可以直接写 `<TextField name="email" rules={[{ type: "email" }]} />`。字段名是唯一的字符串，点号按普通字符处理。未命名控件可以参加校验，但提交数据中没有对应键。条件渲染卸载字段会注销规则并移除当前值。

有 `name` 时表单管理控件值。初始化可使用 `createForm({...})`、`Form.initialValues`、`FormField.initialValue` 或控件默认值，前面的优先。编辑已有数据用 `setFieldsValue`。控件的 `onChange` 仍可用于监听编辑，避免同时用外部 `value` 控制同一个命名字段。

`Checkbox`、`Switch` 绑定布尔值，`Toggle` 绑定按下状态，`ToggleGroup multiple` 和 `FileUpload` 绑定数组。文本、数字、验证码、下拉框、单选组、滑块、日期和时间保留各控件的值类型。

## 规则和触发时机

默认在值改变时校验。`validateTrigger` 可以放在表单、字段或控件上，支持 `"onChange"`、`"onBlur"`、`"onSubmit"` 或数组。字段配置优先于控件，控件优先于表单。提交和主动调用 `validateFields()` 会执行所选字段的全部规则。复合控件的失焦取决于宿主的焦点事件。

| 规则 | 行为 |
| --- | --- |
| `required` | 拒绝空白字符串、空数组、`null`、`undefined`。数字 0 和布尔值 false 有效。必须勾选时写 `{ enum: [true], message: "请同意条款" }` |
| `type` | 支持 `string`、`number`、`integer`、`boolean`、`array`、`email`、`url`。网址接受 HTTP 和 HTTPS。数值规则不转换文本 |
| `min`、`max`、`len` | 比较数值、字符串的 Unicode 码点数或数组元素个数。上下界都包含在内 |
| `pattern`、`enum` | 使用正则表达式匹配字符串，或检查值是否在允许列表中 |
| `validator` | 接收当前值、表单值快照和取消信号。支持同步返回或 Promise。返回错误文本、false 或抛错表示失败，返回 true 或不返回值表示通过 |
| `message`、`warningOnly` | 自定义文案优先于默认提示和校验器返回的错误。告警不阻止提交，也不会设置无障碍 invalid 状态 |

非必填的空值跳过内置格式检查，自定义校验器仍会收到空值。各字段并行检查，同一字段的规则按顺序执行，遇到首条错误即停止。错误优先显示，其次为告警和说明。默认提示跟随中英文环境，可以在应用的 i18n 资源中覆盖 `form.*`。

## 异步查重与关联字段

把下列字段放进同一个 `Form`。示例假定应用已提供 `isTaken(name: string, signal: AbortSignal): Promise<boolean>`，内部请求应转发取消信号。

```tsx
<FormField name="account" label="账号" validateTrigger="onBlur" rules={[
  { required: true, min: 3, max: 24, message: "请输入 3 到 24 个字符" },
  { validator: async (value, _, signal) => {
    if (await isTaken(String(value), signal)) return "该账号已被使用";
  } },
]}>
  <TextField />
</FormField>
<FormField name="password" label="密码" required>
  <TextField type="password" />
</FormField>
<FormField name="confirm" label="确认密码" dependencies={["password"]} rules={[
  { required: true },
  { validator: (value, values) => value === values.password || "两次输入的密码不一致" },
]}>
  <TextField type="password" />
</FormField>
```

修改密码后，已经编辑或校验过的确认密码会重新检查。重新输入、重置、清除校验和卸载字段都会使旧校验失效。即使远端忽略取消信号，旧结果也无法覆盖新状态。等待校验时再次提交会被忽略，期间变更的数据不会按旧快照提交。

## 主动检查与失败处理

```tsx
import type { FormFailure } from "maomi-ui";

async function nextStep() {
  try {
    const values = await form.validateFields(["email", "seats"]);
    console.log(values);
  } catch (error) {
    const failure = error as FormFailure;
    if (!failure.outOfDate && failure.errorFields.length) {
      form.focusField(failure.errorFields[0].name);
    }
  }
}
```

| 调用 | 用途 |
| --- | --- |
| `form.getFieldValue("email")`、`form.getFieldsValue()` | 读取单个值或表单快照 |
| `form.setFieldsValue({ seats: 2 })` | 回填并清除对应旧提示，不触发用户编辑回调 `onValuesChange(changed, all)` |
| `form.getFieldError(name)`、`form.getFieldWarning(name)`、`form.isFieldValidating(name)` | 读取错误、告警列表和异步状态 |
| `form.clearValidate(["email"])` | 保留值并清除提示。省略名称列表时清除全部 |
| `form.resetFields(["email"])` | 恢复初始值，同时清除提示。省略名称列表时重置全部 |
| `form.submit()` | 检查整表，成功调用 `onFinish(values)`，失败调用 `onFinishFailed({ values, errorFields, outOfDate })` |

提交失败时默认滚动到第一个错误控件，并尝试聚焦。实际焦点能力由原生控件决定。设置 `scrollToFirstError={false}` 可关闭自动定位。直接调用 `validateFields` 时，过期的检查以 `outOfDate: true` 拒绝，调用方可以忽略。表单提交会自动丢弃过期结果。

## 独立输入和旧表单

```tsx
<TextField label="工号" validateTrigger={["onChange", "onBlur"]}
  rules={[{ required: true }, { pattern: /^E\d{5}$/, message: "例如 E12345" }]}
  onSubmit={value => console.log(value)} />
```

独立输入支持原有受控和非受控用法。文本提交和验证码自动提交会先检查规则。已有的 `Form.validate`、`onInvalid`、`onSubmit`、函数式 `children` 和手动 `invalid`、`errorMessage` 继续可用。手动错误属性负责展示，需要阻止提交时请配置规则或让 `validate` 返回 false。同时提供两个成功回调时优先调用 `onFinish`。

在仓库根目录执行 `nsh test tests/validation.test.tsx`。加上 `--target windows` 或 `--target web` 可在对应宿主复测。
